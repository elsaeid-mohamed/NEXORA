import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { CouponType } from '../../common/enums/coupon-type.enum';

@Schema({ timestamps: true })
export class Coupon {
  @Prop({ required: true, unique: true, uppercase: true, trim: true, minlength: 3, maxlength: 20 })
  code: string;

  @Prop({ type: String, enum: Object.values(CouponType), required: true })
  type: CouponType;

  @Prop({ required: true, min: 0.01 })
  value: number;

  @Prop({ default: 0, min: 0 })
  minOrderAmount: number;

  @Prop({ type: Number, min: 0.01 })
  maxDiscountAmount?: number;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ type: Number, min: 1 })
  usageLimit?: number;

  @Prop({ type: [MongooseSchema.Types.ObjectId], ref: 'User', default: [] })
  usedBy: Types.ObjectId[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  createdAt: Date;

  updatedAt: Date;
}

export type CouponDocument = HydratedDocument<Coupon>;

export const CouponSchema = SchemaFactory.createForClass(Coupon);
