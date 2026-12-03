import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PopulateOptions, Types } from 'mongoose';
import { DatabaseRepository } from '../../../database/database.repository';
import { Product, ProductDocument } from './product.schema';

export const productPopulation: PopulateOptions[] = [
  { path: 'category', select: 'name slug' },
  { path: 'brand', select: 'name slug logo' },
  { path: 'seller', select: 'firstName lastName' },
];

@Injectable()
export class ProductRepository extends DatabaseRepository<Product> {
  constructor(@InjectModel(Product.name) productModel: Model<Product>) {
    super(productModel);
  }

  findDetailedById(id: string): Promise<ProductDocument | null> {
    return this.model.findById(id).populate(productPopulation).exec();
  }

  async reserveStock(productId: string, quantity: number): Promise<boolean> {
    const result = await this.model.updateOne(
      { _id: productId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity, sold: quantity } },
    );
    return result.modifiedCount === 1;
  }

  async releaseStock(productId: string, quantity: number): Promise<void> {
    await this.model.updateOne({ _id: productId }, { $inc: { stock: quantity, sold: -quantity } });
  }

  async findSellerMap(productIds: string[]): Promise<Map<string, Types.ObjectId>> {
    const products = await this.model.find({ _id: { $in: productIds } }).select('seller').exec();
    return new Map(products.map((product) => [product.id as string, product.seller]));
  }
}
