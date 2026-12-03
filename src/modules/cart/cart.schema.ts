import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ _id: false })
export class CartItemOption {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  value: string;
}

const CartItemOptionSchema = SchemaFactory.createForClass(CartItemOption);

@Schema()
export class CartItem {
  _id: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
  product: Types.ObjectId;

  @Prop({ required: true, min: 1, validate: Number.isInteger })
  quantity: number;

  @Prop({ type: [CartItemOptionSchema], default: [] })
  options: CartItemOption[];
}

const CartItemSchema = SchemaFactory.createForClass(CartItem);

@Schema({ timestamps: true })
export class Cart {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, unique: true })
  user: Types.ObjectId;

  @Prop({ type: [CartItemSchema], default: [] })
  items: CartItem[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Coupon', default: null })
  coupon: Types.ObjectId | null;

  createdAt: Date;

  updatedAt: Date;
}

export type CartDocument = HydratedDocument<Cart>;

export const CartSchema = SchemaFactory.createForClass(Cart);
