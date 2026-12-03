import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DatabaseRepository } from '../../database/database.repository';
import { Wishlist, WishlistDocument } from './wishlist.schema';

@Injectable()
export class WishlistRepository extends DatabaseRepository<Wishlist> {
  constructor(@InjectModel(Wishlist.name) wishlistModel: Model<Wishlist>) {
    super(wishlistModel);
  }

  findDetailedByUser(userId: string): Promise<WishlistDocument | null> {
    return this.model
      .findOne({ user: userId })
      .populate({ path: 'products', select: 'name slug images finalPrice stock' })
      .exec();
  }

  async addProduct(userId: string, productId: string): Promise<void> {
    await this.model.updateOne(
      { user: userId },
      { $addToSet: { products: productId } },
      { upsert: true },
    );
  }

  async removeProduct(userId: string, productId: string): Promise<void> {
    await this.model.updateOne({ user: userId }, { $pull: { products: productId } });
  }
}
