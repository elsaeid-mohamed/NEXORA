import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { FilterQuery, Types } from 'mongoose';
import { CouponType } from '../../common/enums/coupon-type.enum';
import { roundMoney } from '../../common/utils/money.util';
import { CouponRepository } from './coupon.repository';
import { Coupon, CouponDocument } from './coupon.schema';
import { CouponQueryDto } from './dto/coupon-query.dto';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';

export interface CouponEvaluation {
  valid: boolean;
  reason?: string;
  discount: number;
}

@Injectable()
export class CouponService {
  constructor(private readonly couponRepository: CouponRepository) {}

  async create(dto: CreateCouponDto, adminId: string) {
    this.assertValueMatchesType(dto.type, dto.value);
    this.assertNotExpired(dto.expiresAt);

    if (await this.couponRepository.findByCode(dto.code)) {
      throw new ConflictException('Coupon code already exists');
    }

    const coupon = await this.couponRepository.create({
      ...dto,
      createdBy: new Types.ObjectId(adminId),
    });
    return this.toResponse(coupon);
  }

  async list(query: CouponQueryDto) {
    const filter: FilterQuery<Coupon> = {};
    if (query.active !== undefined) {
      filter.isActive = query.active;
    }
    const result = await this.couponRepository.paginate(filter, query);
    return { ...result, items: result.items.map((coupon) => this.toResponse(coupon)) };
  }

  async getById(id: string) {
    return this.toResponse(await this.findExisting(id));
  }

  async update(id: string, dto: UpdateCouponDto) {
    const coupon = await this.findExisting(id);

    if (dto.value !== undefined) {
      this.assertValueMatchesType(coupon.type, dto.value);
    }
    if (dto.expiresAt !== undefined) {
      this.assertNotExpired(dto.expiresAt);
    }

    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    coupon.set(changes);
    await coupon.save();
    return this.toResponse(coupon);
  }

  async remove(id: string) {
    await this.findExisting(id);
    await this.couponRepository.deleteById(id);
    return { message: 'Coupon deleted' };
  }

  async findByCodeOrFail(code: string): Promise<CouponDocument> {
    const coupon = await this.couponRepository.findByCode(code);
    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }
    return coupon;
  }

  consume(couponId: string, userId: string): Promise<boolean> {
    return this.couponRepository.consume(couponId, userId);
  }

  release(couponId: string, userId: string): Promise<void> {
    return this.couponRepository.release(couponId, userId);
  }

  evaluate(coupon: CouponDocument, userId: string, subtotal: number): CouponEvaluation {
    const rejected = (reason: string): CouponEvaluation => ({ valid: false, reason, discount: 0 });

    if (!coupon.isActive) {
      return rejected('Coupon is not active');
    }
    if (coupon.expiresAt.getTime() <= Date.now()) {
      return rejected('Coupon has expired');
    }
    if (coupon.usageLimit !== undefined && coupon.usedBy.length >= coupon.usageLimit) {
      return rejected('Coupon usage limit has been reached');
    }
    if (coupon.usedBy.some((usedById) => usedById.toString() === userId)) {
      return rejected('You have already used this coupon');
    }
    if (subtotal < coupon.minOrderAmount) {
      return rejected(`Minimum order amount for this coupon is ${coupon.minOrderAmount}`);
    }
    return { valid: true, discount: this.calculateDiscount(coupon, subtotal) };
  }

  private calculateDiscount(coupon: CouponDocument, subtotal: number): number {
    if (coupon.type === CouponType.Fixed) {
      return roundMoney(Math.min(coupon.value, subtotal));
    }
    const percentageDiscount = (subtotal * coupon.value) / 100;
    const cappedDiscount =
      coupon.maxDiscountAmount !== undefined
        ? Math.min(percentageDiscount, coupon.maxDiscountAmount)
        : percentageDiscount;
    return roundMoney(Math.min(cappedDiscount, subtotal));
  }

  private assertValueMatchesType(type: CouponType, value: number) {
    if (type === CouponType.Percentage && value > 100) {
      throw new BadRequestException('Percentage coupons cannot exceed 100');
    }
  }

  private assertNotExpired(expiresAt: Date) {
    if (expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('Expiry date must be in the future');
    }
  }

  private async findExisting(id: string): Promise<CouponDocument> {
    const coupon = await this.couponRepository.findById(id);
    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }
    return coupon;
  }

  private toResponse(coupon: CouponDocument) {
    return {
      id: coupon.id as string,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minOrderAmount: coupon.minOrderAmount,
      maxDiscountAmount: coupon.maxDiscountAmount ?? null,
      expiresAt: coupon.expiresAt,
      usageLimit: coupon.usageLimit ?? null,
      usedCount: coupon.usedBy.length,
      isActive: coupon.isActive,
      createdAt: coupon.createdAt,
    };
  }
}
