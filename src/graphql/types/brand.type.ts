import { Field, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Brand')
export class BrandType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  slug: string;

  @Field(() => String, { nullable: true })
  logo: string | null;

  @Field()
  createdAt: Date;
}

@ObjectType('BrandPage')
export class BrandPageType {
  @Field(() => [BrandType])
  items: BrandType[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  limit: number;

  @Field(() => Int)
  totalPages: number;
}
