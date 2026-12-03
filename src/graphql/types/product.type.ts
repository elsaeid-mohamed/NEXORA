import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('ProductAttribute')
export class ProductAttributeType {
  @Field()
  name: string;

  @Field(() => [String])
  values: string[];
}

@ObjectType('ProductCategory')
export class ProductCategoryType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  slug: string;
}

@ObjectType('ProductBrand')
export class ProductBrandType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  slug: string;

  @Field(() => String, { nullable: true })
  logo: string | null;
}

@ObjectType('ProductSeller')
export class ProductSellerType {
  @Field(() => ID)
  id: string;

  @Field()
  firstName: string;

  @Field()
  lastName: string;
}

@ObjectType('Product')
export class ProductType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  slug: string;

  @Field()
  description: string;

  @Field(() => Float)
  price: number;

  @Field(() => Float)
  discountPercent: number;

  @Field(() => Float)
  finalPrice: number;

  @Field(() => Int)
  stock: number;

  @Field()
  inStock: boolean;

  @Field(() => Int)
  sold: number;

  @Field(() => [String])
  images: string[];

  @Field(() => [ProductAttributeType])
  attributes: ProductAttributeType[];

  @Field(() => ProductCategoryType, { nullable: true })
  category: ProductCategoryType | null;

  @Field(() => ProductBrandType, { nullable: true })
  brand: ProductBrandType | null;

  @Field(() => ProductSellerType, { nullable: true })
  seller: ProductSellerType | null;

  @Field(() => Float)
  ratingAverage: number;

  @Field(() => Int)
  ratingCount: number;

  @Field()
  createdAt: Date;
}

@ObjectType('ProductPage')
export class ProductPageType {
  @Field(() => [ProductType])
  items: ProductType[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  limit: number;

  @Field(() => Int)
  totalPages: number;
}
