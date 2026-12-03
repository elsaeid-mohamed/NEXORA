import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

@InputType('CartOptionInput')
export class CartOptionInput {
  @Field()
  @IsString()
  @Length(1, 30)
  name: string;

  @Field()
  @IsString()
  @Length(1, 30)
  value: string;
}

@InputType('AddToCartInput')
export class AddToCartInput {
  @Field(() => ID)
  @IsMongoId()
  productId: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(20)
  quantity: number;

  @Field(() => [CartOptionInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => CartOptionInput)
  options?: CartOptionInput[];
}
