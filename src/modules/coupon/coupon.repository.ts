import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DatabaseRepository } from '../../database/database.repository';
import { Coupon, CouponDocument } from './coupon.schema';

@Injectable()
export class CouponRepository extends DatabaseRepository<Coupon> {
  constructor(@InjectModel(Coupon.name) couponModel: Model<Coupon>) {
    super(couponModel);
  }

  findByCode(code: string): Promise<CouponDocument | null> {
    return this.model.findOne({ code: code.trim().toUpperCase() }).exec();
  }

  async consume(couponId: string, userId: string): Promise<boolean> {
    const result = await this.model.updateOne(
      {
        _id: couponId,
        isActive: true,
        expiresAt: { $gt: new Date() },
        usedBy: { $ne: new Types.ObjectId(userId) },
        $or: [
          { usageLimit: { $exists: false } },
          { usageLimit: null },
          { $expr: { $lt: [{ $size: '$usedBy' }, '$usageLimit'] } },
        ],
      },
      { $addToSet: { usedBy: new Types.ObjectId(userId) } },
    );
    return result.modifiedCount === 1;
  }

  async release(couponId: string, userId: string): Promise<void> {
    await this.model.updateOne({ _id: couponId }, { $pull: { usedBy: new Types.ObjectId(userId) } });
  }
}
