import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ImageUploadModule } from '../../common/multer/image-upload.module';
import { BrandController } from './brand/brand.controller';
import { BrandRepository } from './brand/brand.repository';
import { BrandService } from './brand/brand.service';
import { Brand, BrandSchema } from './brand/brand.schema';
import { CategoryController } from './category/category.controller';
import { CategoryRepository } from './category/category.repository';
import { CategoryService } from './category/category.service';
import { Category, CategorySchema } from './category/category.schema';
import { ProductController } from './product/product.controller';
import { ProductRepository } from './product/product.repository';
import { ProductService } from './product/product.service';
import { Product, ProductSchema } from './product/product.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Brand.name, schema: BrandSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Product.name, schema: ProductSchema },
    ]),
    ImageUploadModule,
  ],
  controllers: [BrandController, CategoryController, ProductController],
  providers: [
    BrandService,
    BrandRepository,
    CategoryService,
    CategoryRepository,
    ProductService,
    ProductRepository,
  ],
  exports: [ProductRepository, ProductService, CategoryService, BrandService],
})
export class CatalogModule {}
