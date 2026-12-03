import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DatabaseRepository } from '../../database/database.repository';
import { Review } from './review.schema';

export interface RatingSummary {
  average: number;
  count: number;
}

@Injectable()
export class ReviewRepository extends DatabaseRepository<Review> {
  constructor(@InjectModel(Review.name) reviewModel: Model<Review>) {
    super(reviewModel);
  }

  async summarize(productId: string): Promise<RatingSummary> {
    const [summary] = await this.aggregate<{ average: number; count: number }>([
      { $match: { product: new Types.ObjectId(productId) } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    return summary
      ? { average: Math.round(summary.average * 10) / 10, count: summary.count }
      : { average: 0, count: 0 };
  }

  async distribution(productId: string): Promise<Record<number, number>> {
    const rows = await this.aggregate<{ _id: number; count: number }>([
      { $match: { product: new Types.ObjectId(productId) } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);
    const result: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    rows.forEach((row) => {
      result[row._id] = row.count;
    });
    return result;
  }
}
