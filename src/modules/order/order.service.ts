import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { FilterQuery, Types } from 'mongoose';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../../common/enums/order.enum';
import { Role } from '../../common/enums/role.enum';
import { RequestUser } from '../../common/types/request-user';
import { ADMIN_ROOM, orderRoom, RealtimeService, userRoom } from '../../realtime/realtime.service';
import { CacheService } from '../../shared/cache.service';
import { EmailService } from '../../shared/email.service';
import { StripeService } from '../../shared/stripe.service';
import { CartRepository } from '../cart/cart.repository';
import { CartLine, CartService } from '../cart/cart.service';
import { ProductRepository } from '../catalog/product/product.repository';
import { CouponService } from '../coupon/coupon.service';
import { UserRepository } from '../user/user.repository';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { OrderRepository } from './order.repository';
import { Order, OrderDocument } from './order.schema';

const MIN_CARD_TOTAL = 1;
const DEFAULT_COUNTRY = 'Egypt';

const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  [OrderStatus.Pending]: OrderStatus.Confirmed,
  [OrderStatus.Confirmed]: OrderStatus.Processing,
  [OrderStatus.Processing]: OrderStatus.Shipped,
  [OrderStatus.Shipped]: OrderStatus.Delivered,
};

const statusHeadings: Partial<Record<OrderStatus, string>> = {
  [OrderStatus.Confirmed]: 'Your order is confirmed',
  [OrderStatus.Processing]: 'Your order is being prepared',
  [OrderStatus.Shipped]: 'Your order is on its way',
  [OrderStatus.Delivered]: 'Your order was delivered',
};

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly cartService: CartService,
    private readonly cartRepository: CartRepository,
    private readonly productRepository: ProductRepository,
    private readonly couponService: CouponService,
    private readonly stripeService: StripeService,
    private readonly userRepository: UserRepository,
    private readonly emailService: EmailService,
    private readonly cacheService: CacheService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async create(user: RequestUser, dto: CreateOrderDto) {
    const cart = await this.cartService.getCart(user.id);
    if (cart.items.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    const unavailable = cart.items.filter((item) => !item.available);
    if (unavailable.length > 0) {
      const names = unavailable.map((item) => item.product.name).join(', ');
      throw new BadRequestException(`Not enough stock for: ${names}`);
    }
    if (dto.paymentMethod === PaymentMethod.Card && cart.total < MIN_CARD_TOTAL) {
      throw new BadRequestException('Card payment requires an order total of at least 1');
    }

    await this.reserveStock(cart.items);
    const sellers = await this.productRepository.findSellerMap(
      cart.items.map((line) => line.product.id),
    );

    let couponId: string | null = null;
    try {
      if (cart.coupon?.valid) {
        couponId = await this.consumeCartCoupon(user.id);
      }

      const order = await this.orderRepository.create({
        orderNumber: this.generateOrderNumber(),
        user: new Types.ObjectId(user.id),
        items: cart.items.map((line) => ({
          product: new Types.ObjectId(line.product.id),
          seller: sellers.get(line.product.id),
          name: line.product.name,
          image: line.product.image,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          options: line.options,
          lineTotal: line.lineTotal,
        })),
        shippingAddress: {
          ...dto.shippingAddress,
          country: dto.shippingAddress.country ?? DEFAULT_COUNTRY,
        },
        paymentMethod: dto.paymentMethod,
        subtotal: cart.subtotal,
        discount: cart.discount,
        total: cart.total,
        couponCode: cart.coupon?.valid ? cart.coupon.code : null,
        coupon: couponId ? new Types.ObjectId(couponId) : null,
        statusHistory: [{ status: OrderStatus.Pending, at: new Date() }],
      });

      await this.cartRepository.clear(user.id);
      await this.cacheService.invalidate('catalog');
      void this.notify(order, 'We received your order', 'Thank you for your order');
      this.publish(order, 'order:created');
      return this.toResponse(order);
    } catch (error) {
      await this.releaseStock(cart.items.map((line) => ({ productId: line.product.id, quantity: line.quantity })));
      if (couponId) {
        await this.couponService.release(couponId, user.id);
      }
      throw error;
    }
  }

  async listMine(userId: string, query: OrderQueryDto) {
    return this.list({ user: new Types.ObjectId(userId), ...this.buildFilter(query) }, query);
  }

  async listAll(query: OrderQueryDto) {
    const filter: FilterQuery<Order> = this.buildFilter(query);
    if (query.user) {
      filter.user = new Types.ObjectId(query.user);
    }
    return this.list(filter, query);
  }

  async listForSeller(sellerId: string, query: OrderQueryDto) {
    const sellerObjectId = new Types.ObjectId(sellerId);
    const result = await this.orderRepository.paginate(
      { 'items.seller': sellerObjectId, ...this.buildFilter(query) },
      { page: query.page, limit: query.limit },
    );
    return {
      ...result,
      items: result.items.map((order) => this.toSellerResponse(order, sellerId)),
    };
  }

  async getById(id: string, user: RequestUser) {
    return this.toResponse(await this.findAccessible(id, user));
  }

  async cancel(id: string, user: RequestUser, reason?: string) {
    const order = await this.findAccessible(id, user);
    const isAdmin = user.role === Role.Admin;
    const cancellable = isAdmin
      ? [OrderStatus.Pending, OrderStatus.Confirmed, OrderStatus.Processing, OrderStatus.Shipped]
      : [OrderStatus.Pending, OrderStatus.Confirmed];
    if (!cancellable.includes(order.status)) {
      throw new ConflictException('This order can no longer be cancelled');
    }

    const defaultReason = isAdmin ? 'Cancelled by admin' : 'Cancelled by customer';
    await this.cancelOrder(order, cancellable, reason ?? defaultReason);
    return this.getById(id, user);
  }

  async updateStatus(id: string, status: OrderStatus) {
    if (status === OrderStatus.Cancelled) {
      throw new BadRequestException('Use the cancel endpoint to cancel an order');
    }

    const order = await this.findExisting(id);
    if (nextStatus[order.status] !== status) {
      throw new ConflictException(`Order cannot move from ${order.status} to ${status}`);
    }
    if (
      status === OrderStatus.Confirmed &&
      order.paymentMethod === PaymentMethod.Card &&
      order.paymentStatus !== PaymentStatus.Paid
    ) {
      throw new ConflictException('Card orders are confirmed automatically once they are paid');
    }

    const set: Partial<Order> = {};
    if (status === OrderStatus.Delivered && order.paymentMethod === PaymentMethod.Cash) {
      set.paymentStatus = PaymentStatus.Paid;
      set.paidAt = new Date();
    }

    const moved = await this.orderRepository.transition(id, { from: [order.status], to: status, set });
    if (!moved) {
      throw new ConflictException('Order was updated by someone else, please try again');
    }

    const updated = await this.findExisting(id);
    const heading = statusHeadings[status];
    if (heading) {
      void this.notify(updated, heading, heading);
    }
    this.publish(updated, 'order:status');
    return this.toResponse(updated);
  }

  async markAsPaid(orderId: string, paymentIntentId: string) {
    const paid = await this.orderRepository.markPaid(orderId, paymentIntentId);
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      return;
    }

    if (paid) {
      void this.notify(order, 'Payment received', 'We received your payment');
      this.publish(order, 'order:paid');
      return;
    }
    if (order.status === OrderStatus.Cancelled && order.paymentStatus !== PaymentStatus.Refunded) {
      await this.stripeService.refundPayment(paymentIntentId, orderId);
      await this.orderRepository.markRefunded(orderId);
    }
  }

  markPaymentFailed(orderId: string) {
    return this.orderRepository.markPaymentFailed(orderId);
  }

  async markRefundedByPaymentIntent(paymentIntentId: string) {
    const order = await this.orderRepository.findByPaymentIntent(paymentIntentId);
    if (order) {
      await this.orderRepository.markRefunded(order.id as string);
    }
  }

  async expireUnpaidCardOrders(paymentWindowInMinutes: number): Promise<number> {
    const threshold = new Date(Date.now() - paymentWindowInMinutes * 60 * 1000);
    const expiredOrders = await this.orderRepository.findExpiredUnpaidCardOrders(threshold);

    let cancelledCount = 0;
    for (const order of expiredOrders) {
      try {
        await this.cancelOrder(order, [OrderStatus.Pending], 'Payment was not completed in time');
        cancelledCount += 1;
      } catch (error) {
        this.logger.warn(error instanceof Error ? error.message : String(error));
      }
    }
    return cancelledCount;
  }

  async findPayableForUser(orderId: string, userId: string): Promise<OrderDocument> {
    const order = await this.orderRepository.findById(orderId);
    if (!order || order.user.toString() !== userId) {
      throw new NotFoundException('Order not found');
    }
    if (order.paymentMethod !== PaymentMethod.Card) {
      throw new BadRequestException('Only card orders require online payment');
    }
    if (order.paymentStatus === PaymentStatus.Paid) {
      throw new ConflictException('Order is already paid');
    }
    if (order.status !== OrderStatus.Pending) {
      throw new ConflictException('Order is not awaiting payment');
    }
    return order;
  }

  private async cancelOrder(order: OrderDocument, allowedFrom: OrderStatus[], reason: string) {
    const needsRefund =
      order.paymentStatus === PaymentStatus.Paid && Boolean(order.stripePaymentIntentId);
    if (needsRefund && order.stripePaymentIntentId) {
      await this.stripeService.refundPayment(order.stripePaymentIntentId, order.id as string);
    }

    const set: Partial<Order> = { cancelledAt: new Date(), cancellationReason: reason };
    if (needsRefund) {
      set.paymentStatus = PaymentStatus.Refunded;
    }
    const cancelled = await this.orderRepository.transition(order.id as string, {
      from: allowedFrom,
      to: OrderStatus.Cancelled,
      set,
    });
    if (!cancelled) {
      throw new ConflictException('Order was updated by someone else, please try again');
    }

    await this.releaseStock(
      order.items.map((item) => ({ productId: item.product.toString(), quantity: item.quantity })),
    );
    if (order.coupon) {
      await this.couponService.release(order.coupon.toString(), order.user.toString());
    }
    await this.cacheService.invalidate('catalog');

    const updated = await this.orderRepository.findById(order.id as string);
    if (updated) {
      void this.notify(updated, 'Your order was cancelled', 'Your order was cancelled');
      this.publish(updated, 'order:cancelled');
    }
  }

  private async reserveStock(lines: CartLine[]) {
    const reserved: { productId: string; quantity: number }[] = [];
    try {
      for (const line of lines) {
        const isReserved = await this.productRepository.reserveStock(line.product.id, line.quantity);
        if (!isReserved) {
          throw new BadRequestException(`Not enough stock for "${line.product.name}"`);
        }
        reserved.push({ productId: line.product.id, quantity: line.quantity });
      }
    } catch (error) {
      await this.releaseStock(reserved);
      throw error;
    }
  }

  private async releaseStock(items: { productId: string; quantity: number }[]) {
    await Promise.all(
      items.map((item) => this.productRepository.releaseStock(item.productId, item.quantity)),
    );
  }

  private async consumeCartCoupon(userId: string): Promise<string> {
    const cart = await this.cartRepository.findByUser(userId);
    const couponId = cart?.coupon?.toString();
    if (!couponId || !(await this.couponService.consume(couponId, userId))) {
      throw new BadRequestException('Coupon is no longer valid, remove it from your cart and retry');
    }
    return couponId;
  }

  private buildFilter(query: OrderQueryDto): FilterQuery<Order> {
    const filter: FilterQuery<Order> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.paymentStatus) {
      filter.paymentStatus = query.paymentStatus;
    }
    return filter;
  }

  private async list(filter: FilterQuery<Order>, query: OrderQueryDto) {
    const result = await this.orderRepository.paginate(filter, {
      page: query.page,
      limit: query.limit,
    });
    return { ...result, items: result.items.map((order) => this.toResponse(order)) };
  }

  private async findExisting(id: string): Promise<OrderDocument> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  private async findAccessible(id: string, user: RequestUser): Promise<OrderDocument> {
    const order = await this.findExisting(id);
    if (user.role !== Role.Admin && order.user.toString() !== user.id) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  private publish(order: OrderDocument, event: string) {
    const sellerRooms = order.items
      .map((item) => item.seller?.toString())
      .filter((sellerId): sellerId is string => Boolean(sellerId))
      .map(userRoom);
    const rooms = [
      ...new Set([
        userRoom(order.user.toString()),
        ADMIN_ROOM,
        orderRoom(order.id as string),
        ...sellerRooms,
      ]),
    ];

    this.realtimeService.emit(rooms, event, {
      orderId: order.id as string,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      total: order.total,
    });
  }

  private generateOrderNumber(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `ORD-${date}-${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  private async notify(order: OrderDocument, subject: string, heading: string) {
    try {
      const user = await this.userRepository.findById(order.user.toString());
      if (!user) {
        return;
      }
      await this.emailService.sendOrderUpdate(user.email, subject, heading, {
        orderNumber: order.orderNumber,
        total: order.total,
        items: order.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        })),
      });
    } catch (error) {
      this.logger.warn(error instanceof Error ? error.message : String(error));
    }
  }

  private toSellerResponse(order: OrderDocument, sellerId: string) {
    const sellerItems = order.items.filter((item) => item.seller?.toString() === sellerId);
    return {
      id: order.id as string,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      items: sellerItems.map((item) => ({
        product: item.product.toString(),
        name: item.name,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        options: item.options.map((option) => ({ name: option.name, value: option.value })),
        lineTotal: item.lineTotal,
      })),
      sellerTotal: sellerItems.reduce((sum, item) => sum + item.lineTotal, 0),
      shippingAddress: {
        fullName: order.shippingAddress.fullName,
        phone: order.shippingAddress.phone,
        addressLine: order.shippingAddress.addressLine,
        city: order.shippingAddress.city,
        country: order.shippingAddress.country,
      },
      createdAt: order.createdAt,
    };
  }

  private toResponse(order: OrderDocument) {
    return {
      id: order.id as string,
      orderNumber: order.orderNumber,
      user: order.user.toString(),
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      items: order.items.map((item) => ({
        product: item.product.toString(),
        name: item.name,
        image: item.image,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        options: item.options.map((option) => ({ name: option.name, value: option.value })),
        lineTotal: item.lineTotal,
      })),
      shippingAddress: {
        fullName: order.shippingAddress.fullName,
        phone: order.shippingAddress.phone,
        addressLine: order.shippingAddress.addressLine,
        city: order.shippingAddress.city,
        country: order.shippingAddress.country,
        postalCode: order.shippingAddress.postalCode ?? null,
      },
      subtotal: order.subtotal,
      discount: order.discount,
      total: order.total,
      couponCode: order.couponCode,
      statusHistory: order.statusHistory.map((change) => ({ status: change.status, at: change.at })),
      paidAt: order.paidAt ?? null,
      cancelledAt: order.cancelledAt ?? null,
      cancellationReason: order.cancellationReason ?? null,
      createdAt: order.createdAt,
    };
  }
}
