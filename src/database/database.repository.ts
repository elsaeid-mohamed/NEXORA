import {
  FilterQuery,
  HydratedDocument,
  Model,
  PipelineStage,
  PopulateOptions,
  UpdateQuery,
} from 'mongoose';

export interface PaginationOptions {
  page: number;
  limit: number;
  sort?: Record<string, 1 | -1>;
  populate?: PopulateOptions[];
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export abstract class DatabaseRepository<T> {
  constructor(protected readonly model: Model<T>) {}

  async create(data: Partial<T>): Promise<HydratedDocument<T>> {
    const [document] = await this.model.create([data]);
    return document as HydratedDocument<T>;
  }

  findOne(filter: FilterQuery<T>): Promise<HydratedDocument<T> | null> {
    return this.model.findOne(filter).exec() as Promise<HydratedDocument<T> | null>;
  }

  findById(id: string): Promise<HydratedDocument<T> | null> {
    return this.model.findById(id).exec() as Promise<HydratedDocument<T> | null>;
  }

  async exists(filter: FilterQuery<T>): Promise<boolean> {
    return (await this.model.exists(filter)) !== null;
  }

  count(filter: FilterQuery<T>): Promise<number> {
    return this.model.countDocuments(filter).exec();
  }

  aggregate<R>(pipeline: PipelineStage[]): Promise<R[]> {
    return this.model.aggregate<R>(pipeline).exec();
  }

  async paginate(
    filter: FilterQuery<T>,
    { page, limit, sort = { createdAt: -1 }, populate }: PaginationOptions,
  ): Promise<PaginatedResult<HydratedDocument<T>>> {
    const query = this.model
      .find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit);
    if (populate) {
      query.populate(populate);
    }

    const [items, total] = await Promise.all([query.exec(), this.count(filter)]);
    return {
      items: items as HydratedDocument<T>[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  updateById(id: string, update: UpdateQuery<T>): Promise<HydratedDocument<T> | null> {
    return this.model
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .exec() as Promise<HydratedDocument<T> | null>;
  }

  deleteById(id: string): Promise<HydratedDocument<T> | null> {
    return this.model.findByIdAndDelete(id).exec() as Promise<HydratedDocument<T> | null>;
  }
}
