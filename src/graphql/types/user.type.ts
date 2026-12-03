import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { Role } from '../../common/enums/role.enum';

@ObjectType('User')
export class UserType {
  @Field(() => ID)
  id: string;

  @Field()
  firstName: string;

  @Field()
  lastName: string;

  @Field()
  email: string;

  @Field()
  phone: string;

  @Field(() => Role)
  role: Role;

  @Field()
  isEmailConfirmed: boolean;

  @Field(() => String, { nullable: true })
  profileImage: string | null;

  @Field()
  createdAt: Date;
}

@ObjectType('UserPage')
export class UserPageType {
  @Field(() => [UserType])
  items: UserType[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  limit: number;

  @Field(() => Int)
  totalPages: number;
}
