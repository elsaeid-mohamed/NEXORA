import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FilterQuery, Types } from 'mongoose';
import { OrderStatus } from '../../common/enums/order.enum';
import { Role } from '../../common/enums/role.enum';
import { RequestUser } from '../../common/types/request-user';
import { RealtimeService, userRoom } from '../../realtime/realtime.service';
import { CacheService } from '../../shared/cache.service';
import { ProductRepository } from '../catalog/product/product.repository';
import { ProductDocument } from '../catalog/product/product.schema';
import { OrderRepository } from '../order/order.repository';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewRepository } from './review.repository';
import { Review, ReviewDocument } from './review.schema';

interface Reviewer {
  id: string;
  firstName: string;
  lastName: string;
}

const reviewerPopulation = [{ path: 'user', select: 'firstName lastName' }];

@Injectable()
export class ReviewService {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly productRepository: ProductRepository,
    private readonly orderRepository: OrderRepository,
    private readonly cacheService: CacheService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async create(productId: string, user: RequestUser, dto: CreateReviewDto) {
    const product = await this.findProduct(productId);
    if (product.seller.toString() === user.id) {
      throw new ForbiddenException('You cannot review your own product');
    }

    const purchase = await this.orderRepository.findOne({
      user: new Types.ObjectId(user.id),
      status: OrderStatus.Delivered,
      'items.product': product._id,
    });
    if (!purchase) {
      throw new ForbiddenException('You can only review products from delivered orders');
    }

    if (await this.reviewRepository.exists({ user: purchase.user, product: product._id })) {
      throw new ConflictException('You already reviewed this product');
    }

    const review = await this.reviewRepository.create({
      product: product._id,
      user: new Types.ObjectId(user.id),
      order: purchase._id,
      rating: dto.rating,
      comment: dto.comment,
    });

    await this.refreshProductRating(productId);
    this.realtimeService.emit([userRoom(product.seller.toString())], 'review:created', {
      productId,
      productName: product.name,
      rating: dto.rating,
    });
    return this.getReview(review.id as string);
  }

  async update(reviewId: string, user: RequestUser, dto: UpdateReviewDto) {
    const review = await this.findOwned(reviewId, user.id);
    if (dto.rating !== undefined) {
      review.rating = dto.rating;
    }
    if (dto.comment !== undefined) {
      review.comment = dto.comment;
    }
    await review.save();

    await this.refreshProductRating(review.product.toString());
    return this.getReview(reviewId);
  }

  async remove(reviewId: string, user: RequestUser) {
    const review =
      user.role === Role.Admin
        ? await this.findExisting(reviewId)
        : await this.findOwned(reviewId, user.id);

    await this.reviewRepository.deleteById(reviewId);
    await this.refreshProductRating(review.product.toString());
    return { message: 'Review deleted' };
  }

  async listByProduct(productId: string, query: ReviewQueryDto) {
    const product = await this.findProduct(productId);
    const result = await this.reviewRepository.paginate(
      { product: product._id },
      { page: query.page, limit: query.limit, populate: reviewerPopulation },
    );
    return {
      summary: {
        average: product.ratingAverage,
        count: product.ratingCount,
        distribution: await this.reviewRepository.distribution(productId),
      },
      ...result,
      items: result.items.map((review) => this.toResponse(review)),
    };
  }

  async listAll(query: ReviewQueryDto) {
    const filter: FilterQuery<Review> = {};
    if (query.product) {
      filter.product = new Types.ObjectId(query.product);
    }
    if (query.user) {
      filter.user = new Types.ObjectId(query.user);
    }
    if (query.rating) {
      filter.rating = query.rating;
    }

    const result = await this.reviewRepository.paginate(filter, {
      page: query.page,
      limit: query.limit,
      populate: reviewerPopulation,
    });
    return { ...result, items: result.items.map((review) => this.toResponse(review)) };
  }

  private async refreshProductRating(productId: string) {
    const summary = await this.reviewRepository.summarize(productId);
    await this.productRepository.updateById(productId, {
      ratingAverage: summary.average,
      ratingCount: summary.count,
    });
    await this.cacheService.invalidate('catalog');
  }

  private async getReview(reviewId: string) {
    const [review] = (
      await this.reviewRepository.paginate(
        { _id: new Types.ObjectId(reviewId) },
        { page: 1, limit: 1, populate: reviewerPopulation },
      )
    ).items;
    return this.toResponse(review);
  }

  private async findProduct(productId: string): Promise<ProductDocument> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  private async findExisting(reviewId: string): Promise<ReviewDocument> {
    const review = await this.reviewRepository.findById(reviewId);
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return review;
  }

  private async findOwned(reviewId: string, userId: string): Promise<ReviewDocument> {
    const review = await this.findExisting(reviewId);
    if (review.user.toString() !== userId) {
      throw new NotFoundException('Review not found');
    }
    return review;
  }

  private toResponse(review: ReviewDocument) {
    const reviewer = review.user as unknown as Reviewer | null;
    return {
      id: review.id as string,
      product: review.product.toString(),
      rating: review.rating,
      comment: review.comment ?? null,
      reviewer: reviewer
        ? { id: reviewer.id, name: `${reviewer.firstName} ${reviewer.lastName.charAt(0)}.` }
        : null,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
    };
  }
}
