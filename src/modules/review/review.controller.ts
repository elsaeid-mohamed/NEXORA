import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Auth } from '../../common/decorators/auth.decorator';
import { Cacheable } from '../../common/decorators/cacheable.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { RequestUser } from '../../common/types/request-user';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewService } from './review.service';

@Controller()
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Post('products/:productId/reviews')
  @Auth()
  create(
    @Param('productId', ParseObjectIdPipe) productId: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewService.create(productId, user, dto);
  }

  @Get('products/:productId/reviews')
  @Cacheable('catalog')
  listByProduct(
    @Param('productId', ParseObjectIdPipe) productId: string,
    @Query() query: ReviewQueryDto,
  ) {
    return this.reviewService.listByProduct(productId, query);
  }

  @Get('reviews')
  @Auth(Role.Admin)
  listAll(@Query() query: ReviewQueryDto) {
    return this.reviewService.listAll(query);
  }

  @Patch('reviews/:id')
  @Auth()
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewService.update(id, user, dto);
  }

  @Delete('reviews/:id')
  @Auth()
  remove(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: RequestUser) {
    return this.reviewService.remove(id, user);
  }
}
