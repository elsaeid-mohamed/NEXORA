import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { CouponType } from '../../common/enums/coupon-type.enum';

@ObjectType('CartProduct')
export class CartProductType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  slug: string;

  @Field(() => String, { nullable: true })
  image: string | null;

  @Field(() => Float)
  finalPrice: number;

  @Field(() => Int)
  stock: number;
}

@ObjectType('CartOption')
export class CartOptionType {
  @Field()
  name: string;

  @Field()
  value: string;
}

@ObjectType('CartItem')
export class CartItemType {
  @Field(() => ID)
  id: string;

  @Field(() => CartProductType)
  product: CartProductType;

  @Field(() => Int)
  quantity: number;

  @Field(() => [CartOptionType])
  options: CartOptionType[];

  @Field(() => Float)
  unitPrice: number;

  @Field(() => Float)
  lineTotal: number;

  @Field()
  available: boolean;
}

@ObjectType('CartCoupon')
export class CartCouponType {
  @Field()
  code: string;

  @Field(() => CouponType)
  type: CouponType;

  @Field(() => Float)
  value: number;

  @Field()
  valid: boolean;

  @Field(() => String, { nullable: true })
  reason: string | null;

  @Field(() => Float)
  discount: number;
}

@ObjectType('Cart')
export class CartType {
  @Field(() => ID, { nullable: true })
  id: string | null;

  @Field(() => [CartItemType])
  items: CartItemType[];

  @Field(() => Int)
  itemCount: number;

  @Field(() => Float)
  subtotal: number;

  @Field(() => Float)
  discount: number;

  @Field(() => Float)
  total: number;

  @Field(() => CartCouponType, { nullable: true })
  coupon: CartCouponType | null;
}
