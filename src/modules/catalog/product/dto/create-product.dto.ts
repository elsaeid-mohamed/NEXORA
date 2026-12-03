import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { parseAttributes } from './parse-attributes.util';
import { ProductAttributeDto } from './product-attribute.dto';

export class CreateProductDto {
  @IsString()
  @Length(2, 150)
  name: string;

  @IsString()
  @Length(10, 5000)
  description: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  price: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(90)
  discountPercent?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock: number;

  @IsMongoId()
  category: string;

  @IsMongoId()
  brand: string;

  @IsOptional()
  @Transform(parseAttributes)
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  attributes?: ProductAttributeDto[];
}
