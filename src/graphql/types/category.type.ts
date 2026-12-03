import { Field, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Category')
export class CategoryType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field()
  slug: string;

  @Field(() => String, { nullable: true })
  image: string | null;

  @Field(() => ID, { nullable: true })
  parent: string | null;

  @Field(() => [CategoryType], { nullable: true })
  children?: CategoryType[];

  @Field()
  createdAt: Date;
}

@ObjectType('CategoryPage')
export class CategoryPageType {
  @Field(() => [CategoryType])
  items: CategoryType[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  limit: number;

  @Field(() => Int)
  totalPages: number;
}
