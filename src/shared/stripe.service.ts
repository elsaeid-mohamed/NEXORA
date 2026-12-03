import { BadRequestException, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

export interface PayableOrder {
  id: string;
  orderNumber: string;
  items: { name: string; unitPrice: number; quantity: number }[];
  discount: number;
  total: number;
}

export interface CheckoutSessionResult {
  id: string;
  url: string;
}

export interface PaymentIntentResult {
  id: string;
  clientSecret: string;
  status: string;
}

@Injectable()
export class StripeService {
  private readonly client: Stripe;
  private readonly webhookSecret: string;
  private readonly currency: string;
  private readonly clientUrl: string;
  private readonly testMode: boolean;
  private readonly logger = new Logger(StripeService.name);

  constructor(config: ConfigService) {
    const secretKey = config.getOrThrow<string>('STRIPE_SECRET_KEY');
    this.client = new Stripe(secretKey);
    this.webhookSecret = config.getOrThrow<string>('STRIPE_WEBHOOK_SECRET');
    this.currency = config.get<string>('STRIPE_CURRENCY', 'usd').toLowerCase();
    this.clientUrl = config.get<string>('CLIENT_URL', 'http://localhost:3000');
    this.testMode = secretKey.startsWith('sk_test_');
  }

  isTestMode(): boolean {
    return this.testMode;
  }

  async createCheckoutSession(order: PayableOrder, customerEmail: string): Promise<CheckoutSessionResult> {
    return this.run(async () => {
      const discountCoupon =
        order.discount > 0
          ? await this.client.coupons.create({
              amount_off: this.toMinorUnits(order.discount),
              currency: this.currency,
              duration: 'once',
              name: `Discount for ${order.orderNumber}`,
            })
          : undefined;

      const session = await this.client.checkout.sessions.create({
        mode: 'payment',
        client_reference_id: order.id,
        customer_email: customerEmail,
        line_items: order.items.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: this.currency,
            unit_amount: this.toMinorUnits(item.unitPrice),
            product_data: { name: item.name },
          },
        })),
        discounts: discountCoupon ? [{ coupon: discountCoupon.id }] : undefined,
        metadata: { orderId: order.id },
        payment_intent_data: { metadata: { orderId: order.id } },
        success_url: `${this.clientUrl}/orders/${order.id}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${this.clientUrl}/orders/${order.id}/cancelled`,
      });

      if (!session.url) {
        throw new InternalServerErrorException('Stripe did not return a checkout url');
      }
      return { id: session.id, url: session.url };
    });
  }

  createPaymentIntent(order: PayableOrder): Promise<PaymentIntentResult> {
    return this.run(async () => {
      const intent = await this.client.paymentIntents.create(
        {
          amount: this.toMinorUnits(order.total),
          currency: this.currency,
          metadata: { orderId: order.id, orderNumber: order.orderNumber },
          automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
        },
        { idempotencyKey: `payment-intent-${order.id}-${this.toMinorUnits(order.total)}` },
      );
      return this.toIntentResult(intent);
    });
  }

  retrievePaymentIntent(intentId: string): Promise<PaymentIntentResult> {
    return this.run(async () => this.toIntentResult(await this.client.paymentIntents.retrieve(intentId)));
  }

  confirmTestPayment(intentId: string): Promise<PaymentIntentResult> {
    return this.run(async () => {
      const intent = await this.client.paymentIntents.confirm(intentId, {
        payment_method: 'pm_card_visa',
      });
      return this.toIntentResult(intent);
    });
  }

  async refundPayment(intentId: string, orderId: string): Promise<void> {
    await this.run(() =>
      this.client.refunds.create(
        { payment_intent: intentId },
        { idempotencyKey: `refund-${orderId}` },
      ),
    );
  }

  constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event {
    try {
      return this.client.webhooks.constructEvent(rawBody, signature, this.webhookSecret);
    } catch {
      throw new BadRequestException('Invalid webhook signature');
    }
  }

  private toIntentResult(intent: Stripe.PaymentIntent): PaymentIntentResult {
    if (!intent.client_secret) {
      throw new InternalServerErrorException('Stripe did not return a client secret');
    }
    return { id: intent.id, clientSecret: intent.client_secret, status: intent.status };
  }

  private toMinorUnits(amount: number): number {
    return Math.round(amount * 100);
  }

  private async run<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }
      this.logger.error(error instanceof Error ? error.message : String(error));
      throw new BadRequestException('Payment provider rejected the request');
    }
  }
}
