import { IsMongoId, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../../common/dto/pagination-query.dto';

export class CategoryQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsMongoId()
  parent?: string;
}
