import { ConflictException, ForbiddenException, Injectable, BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import Stripe from 'stripe';
import { RequestUser } from '../../common/types/request-user';
import { RedisService } from '../../shared/redis.service';
import { PayableOrder, StripeService } from '../../shared/stripe.service';
import { OrderRepository } from './order.repository';
import { OrderDocument } from './order.schema';
import { OrderService } from './order.service';

const WEBHOOK_EVENT_TTL_IN_SECONDS = 7 * 24 * 60 * 60;

@Injectable()
export class PaymentService {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderRepository: OrderRepository,
    private readonly stripeService: StripeService,
    private readonly redisService: RedisService,
  ) {}

  async createCheckoutSession(orderId: string, user: RequestUser) {
    const order = await this.orderService.findPayableForUser(orderId, user.id);
    const session = await this.stripeService.createCheckoutSession(this.toPayable(order), user.email);
    await this.orderRepository.setStripeReferences(orderId, { stripeSessionId: session.id });
    return { sessionId: session.id, url: session.url };
  }

  async createPaymentIntent(orderId: string, user: RequestUser) {
    const order = await this.orderService.findPayableForUser(orderId, user.id);

    if (order.stripePaymentIntentId) {
      const existing = await this.stripeService.retrievePaymentIntent(order.stripePaymentIntentId);
      if (existing.status === 'succeeded') {
        throw new ConflictException('Payment was already completed for this order');
      }
      if (existing.status !== 'canceled') {
        return { paymentIntentId: existing.id, clientSecret: existing.clientSecret, status: existing.status };
      }
    }

    const intent = await this.stripeService.createPaymentIntent(this.toPayable(order));
    await this.orderRepository.setStripeReferences(orderId, { stripePaymentIntentId: intent.id });
    return { paymentIntentId: intent.id, clientSecret: intent.clientSecret, status: intent.status };
  }

  async confirmPayment(orderId: string, user: RequestUser) {
    if (!this.stripeService.isTestMode()) {
      throw new ForbiddenException('Server-side payment confirmation is only available in test mode');
    }

    const order = await this.orderService.findPayableForUser(orderId, user.id);
    if (!order.stripePaymentIntentId) {
      throw new BadRequestException('Create a payment intent for this order first');
    }

    const intent = await this.stripeService.confirmTestPayment(order.stripePaymentIntentId);
    const paid = intent.status === 'succeeded';
    if (paid) {
      await this.orderService.markAsPaid(orderId, intent.id);
    }
    return { status: intent.status, paid };
  }

  async handleWebhook(rawBody: Buffer, signature: string) {
    const event = this.stripeService.constructWebhookEvent(rawBody, signature);

    const eventKey = `stripe:event:${event.id}`;
    const isFirstDelivery = await this.redisService.setIfNotExists(
      eventKey,
      '1',
      WEBHOOK_EVENT_TTL_IN_SECONDS,
    );
    if (!isFirstDelivery) {
      return { received: true, duplicate: true };
    }

    try {
      await this.processEvent(event);
    } catch (error) {
      await this.redisService.del(eventKey);
      throw error;
    }
    return { received: true };
  }

  private async processEvent(event: Stripe.Event) {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const orderId = session.metadata?.orderId ?? session.client_reference_id;
        const intentId = this.extractId(session.payment_intent);
        if (session.payment_status === 'paid' && this.isOrderId(orderId) && intentId) {
          await this.orderService.markAsPaid(orderId, intentId);
        }
        break;
      }
      case 'payment_intent.succeeded': {
        const intent = event.data.object;
        const orderId = intent.metadata?.orderId;
        if (this.isOrderId(orderId)) {
          await this.orderService.markAsPaid(orderId, intent.id);
        }
        break;
      }
      case 'payment_intent.payment_failed': {
        const orderId = event.data.object.metadata?.orderId;
        if (this.isOrderId(orderId)) {
          await this.orderService.markPaymentFailed(orderId);
        }
        break;
      }
      case 'charge.refunded': {
        const intentId = this.extractId(event.data.object.payment_intent);
        if (intentId) {
          await this.orderService.markRefundedByPaymentIntent(intentId);
        }
        break;
      }
      default:
        break;
    }
  }

  private toPayable(order: OrderDocument): PayableOrder {
    return {
      id: order.id as string,
      orderNumber: order.orderNumber,
      items: order.items.map((item) => ({
        name: item.name,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
      })),
      discount: order.discount,
      total: order.total,
    };
  }

  private extractId(value: string | { id: string } | null | undefined): string | null {
    if (!value) {
      return null;
    }
    return typeof value === 'string' ? value : value.id;
  }

  private isOrderId(value: string | null | undefined): value is string {
    return typeof value === 'string' && Types.ObjectId.isValid(value);
  }
}
