import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../../common/enums/order.enum';

@Schema({ _id: false })
export class OrderItemOption {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  value: string;
}

const OrderItemOptionSchema = SchemaFactory.createForClass(OrderItemOption);

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
  product: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', index: true })
  seller?: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ type: String, default: null })
  image: string | null;

  @Prop({ required: true, min: 0 })
  unitPrice: number;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ type: [OrderItemOptionSchema], default: [] })
  options: OrderItemOption[];

  @Prop({ required: true, min: 0 })
  lineTotal: number;
}

const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ _id: false })
export class ShippingAddress {
  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ required: true, trim: true })
  phone: string;

  @Prop({ required: true, trim: true })
  addressLine: string;

  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ required: true, trim: true })
  country: string;

  @Prop({ type: String, trim: true })
  postalCode?: string;
}

const ShippingAddressSchema = SchemaFactory.createForClass(ShippingAddress);

@Schema({ _id: false })
export class StatusChange {
  @Prop({ type: String, enum: Object.values(OrderStatus), required: true })
  status: OrderStatus;

  @Prop({ type: Date, required: true })
  at: Date;
}

const StatusChangeSchema = SchemaFactory.createForClass(StatusChange);

@Schema({ timestamps: true })
export class Order {
  @Prop({ required: true, unique: true })
  orderNumber: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  user: Types.ObjectId;

  @Prop({ type: [OrderItemSchema], required: true })
  items: OrderItem[];

  @Prop({ type: ShippingAddressSchema, required: true })
  shippingAddress: ShippingAddress;

  @Prop({ type: String, enum: Object.values(PaymentMethod), required: true })
  paymentMethod: PaymentMethod;

  @Prop({ type: String, enum: Object.values(PaymentStatus), default: PaymentStatus.Unpaid })
  paymentStatus: PaymentStatus;

  @Prop({ type: String, enum: Object.values(OrderStatus), default: OrderStatus.Pending, index: true })
  status: OrderStatus;

  @Prop({ type: [StatusChangeSchema], default: [] })
  statusHistory: StatusChange[];

  @Prop({ required: true, min: 0 })
  subtotal: number;

  @Prop({ default: 0, min: 0 })
  discount: number;

  @Prop({ required: true, min: 0 })
  total: number;

  @Prop({ type: String, default: null })
  couponCode: string | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Coupon', default: null })
  coupon: Types.ObjectId | null;

  @Prop({ type: String, index: true })
  stripePaymentIntentId?: string;

  @Prop({ type: String })
  stripeSessionId?: string;

  @Prop({ type: Date })
  paidAt?: Date;

  @Prop({ type: Date })
  cancelledAt?: Date;

  @Prop({ type: String })
  cancellationReason?: string;

  createdAt: Date;

  updatedAt: Date;
}

export type OrderDocument = HydratedDocument<Order>;

export const OrderSchema = SchemaFactory.createForClass(Order);
