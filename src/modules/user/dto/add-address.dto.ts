import { IsBoolean, IsOptional, IsString, Length, Matches } from 'class-validator';

export class AddAddressDto {
  @IsString()
  @Length(1, 30)
  label: string;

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

  @IsString()
  @Length(2, 60)
  country: string;

  @IsOptional()
  @IsString()
  @Length(3, 12)
  postalCode?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
