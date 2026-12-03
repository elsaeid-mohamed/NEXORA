import { Type } from 'class-transformer';
import { IsDefined, IsEnum, IsOptional, IsString, Length, Matches, ValidateNested } from 'class-validator';
import { PaymentMethod } from '../../../common/enums/order.enum';

export class ShippingAddressDto {
  @IsString()
  @Length(2, 60)
  fullName: string;

  @Matches(/^\+?[0-9]{10,15}$/, { message: 'phone must be a valid phone number' })
  phone: string;

  @IsString()
  @Length(5, 200)
  addressLine: string;

  @IsString()
  @Length(2, 60)
  city: string;

  @IsOptional()
  @IsString()
  @Length(2, 60)
  country?: string;

  @IsOptional()
  @IsString()
  @Length(3, 12)
  postalCode?: string;
}

export class CreateOrderDto {
  @IsDefined()
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress: ShippingAddressDto;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;
}
