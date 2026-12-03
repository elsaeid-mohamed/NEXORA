import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { StoredImage, StoredImageSchema } from '../../../database/stored-image.schema';

@Schema({ _id: false })
export class ProductAttribute {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: [String], required: true })
  values: string[];
}

const ProductAttributeSchema = SchemaFactory.createForClass(ProductAttribute);

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 150 })
  name: string;

  @Prop({ required: true, index: true })
  slug: string;

  @Prop({ required: true, trim: true, maxlength: 5000 })
  description: string;

  @Prop({ required: true, min: 0.01 })
  price: number;

  @Prop({ default: 0, min: 0, max: 90 })
  discountPercent: number;

  @Prop({ required: true, min: 0, index: true })
  finalPrice: number;

  @Prop({ required: true, min: 0, validate: Number.isInteger })
  stock: number;

  @Prop({ default: 0, min: 0 })
  sold: number;

  @Prop({ type: [StoredImageSchema], default: [] })
  images: StoredImage[];

  @Prop({ type: [ProductAttributeSchema], default: [] })
  attributes: ProductAttribute[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Category', required: true, index: true })
  category: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Brand', required: true, index: true })
  brand: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  seller: Types.ObjectId;

  @Prop({ default: 0, min: 0, max: 5 })
  ratingAverage: number;

  @Prop({ default: 0, min: 0 })
  ratingCount: number;

  createdAt: Date;

  updatedAt: Date;
}

export type ProductDocument = HydratedDocument<Product>;

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.pre('validate', async function () {
  if (this.isNew || this.isModified('price') || this.isModified('discountPercent')) {
    const discounted = this.price * (1 - this.discountPercent / 100);
    this.finalPrice = Math.round(discounted * 100) / 100;
  }
});
