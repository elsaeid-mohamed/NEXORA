import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../../common/enums/order.enum';
import { DatabaseRepository } from '../../database/database.repository';
import { Order, OrderDocument } from './order.schema';

interface TransitionOptions {
  from: OrderStatus[];
  to: OrderStatus;
  set?: Partial<Order>;
}

@Injectable()
export class OrderRepository extends DatabaseRepository<Order> {
  constructor(@InjectModel(Order.name) orderModel: Model<Order>) {
    super(orderModel);
  }

  async transition(orderId: string, { from, to, set = {} }: TransitionOptions): Promise<boolean> {
    const result = await this.model.updateOne(
      { _id: orderId, status: { $in: from } },
      {
        $set: { ...set, status: to },
        $push: { statusHistory: { status: to, at: new Date() } },
      },
    );
    return result.modifiedCount === 1;
  }

  async markPaid(orderId: string, paymentIntentId: string): Promise<boolean> {
    const result = await this.model.updateOne(
      {
        _id: orderId,
        status: OrderStatus.Pending,
        paymentStatus: { $in: [PaymentStatus.Unpaid, PaymentStatus.Failed] },
      },
      {
        $set: {
          paymentStatus: PaymentStatus.Paid,
          paidAt: new Date(),
          stripePaymentIntentId: paymentIntentId,
          status: OrderStatus.Confirmed,
        },
        $push: { statusHistory: { status: OrderStatus.Confirmed, at: new Date() } },
      },
    );
    return result.modifiedCount === 1;
  }

  async markPaymentFailed(orderId: string): Promise<void> {
    await this.model.updateOne(
      { _id: orderId, paymentStatus: PaymentStatus.Unpaid },
      { $set: { paymentStatus: PaymentStatus.Failed } },
    );
  }

  async markRefunded(orderId: string): Promise<void> {
    await this.model.updateOne(
      { _id: orderId, paymentStatus: { $ne: PaymentStatus.Refunded } },
      { $set: { paymentStatus: PaymentStatus.Refunded } },
    );
  }

  async setStripeReferences(
    orderId: string,
    references: { stripeSessionId?: string; stripePaymentIntentId?: string },
  ): Promise<void> {
    await this.model.updateOne({ _id: orderId }, { $set: references });
  }

  findByPaymentIntent(paymentIntentId: string): Promise<OrderDocument | null> {
    return this.model.findOne({ stripePaymentIntentId: paymentIntentId }).exec();
  }

  findExpiredUnpaidCardOrders(createdBefore: Date): Promise<OrderDocument[]> {
    return this.model
      .find({
        paymentMethod: PaymentMethod.Card,
        status: OrderStatus.Pending,
        paymentStatus: { $in: [PaymentStatus.Unpaid, PaymentStatus.Failed] },
        createdAt: { $lt: createdBefore },
      })
      .limit(100)
      .exec();
  }
}
