import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DatabaseRepository } from '../../database/database.repository';
import { Cart, CartDocument } from './cart.schema';

@Injectable()
export class CartRepository extends DatabaseRepository<Cart> {
  constructor(@InjectModel(Cart.name) cartModel: Model<Cart>) {
    super(cartModel);
  }

  findByUser(userId: string): Promise<CartDocument | null> {
    return this.model.findOne({ user: userId }).exec();
  }

  findDetailedByUser(userId: string): Promise<CartDocument | null> {
    return this.model
      .findOne({ user: userId })
      .populate({ path: 'items.product', select: 'name slug images finalPrice stock' })
      .populate('coupon')
      .exec();
  }

  async removeItems(cartId: Types.ObjectId, itemIds: Types.ObjectId[]): Promise<void> {
    await this.model.updateOne({ _id: cartId }, { $pull: { items: { _id: { $in: itemIds } } } });
  }

  async clear(userId: string): Promise<void> {
    await this.model.updateOne({ user: userId }, { $set: { items: [], coupon: null } });
  }

  async detachCoupon(cartId: Types.ObjectId): Promise<void> {
    await this.model.updateOne({ _id: cartId }, { $set: { coupon: null } });
  }
}
