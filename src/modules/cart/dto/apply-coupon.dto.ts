import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

export class ApplyCouponDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Length(3, 20)
  code: string;
}
