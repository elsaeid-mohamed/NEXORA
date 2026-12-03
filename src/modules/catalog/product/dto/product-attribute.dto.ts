import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsString, Length } from 'class-validator';

export class ProductAttributeDto {
  @IsString()
  @Length(1, 30)
  name: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @Length(1, 30, { each: true })
  values: string[];
}
