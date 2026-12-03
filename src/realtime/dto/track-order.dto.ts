import { IsMongoId } from 'class-validator';

export class TrackOrderDto {
  @IsMongoId()
  orderId: string;
}
