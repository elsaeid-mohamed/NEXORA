import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DatabaseRepository } from '../../../database/database.repository';
import { Brand } from './brand.schema';

@Injectable()
export class BrandRepository extends DatabaseRepository<Brand> {
  constructor(@InjectModel(Brand.name) brandModel: Model<Brand>) {
    super(brandModel);
  }
}
