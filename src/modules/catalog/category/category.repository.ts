import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DatabaseRepository } from '../../../database/database.repository';
import { Category, CategoryDocument } from './category.schema';

@Injectable()
export class CategoryRepository extends DatabaseRepository<Category> {
  constructor(@InjectModel(Category.name) categoryModel: Model<Category>) {
    super(categoryModel);
  }

  findChildren(parentId: string): Promise<CategoryDocument[]> {
    return this.model.find({ parent: parentId }).sort({ name: 1 }).exec();
  }

  async findIdsWithChildren(categoryId: string): Promise<string[]> {
    const children = await this.model.find({ parent: categoryId }).select('_id').exec();
    return [categoryId, ...children.map((child) => child.id as string)];
  }
}
