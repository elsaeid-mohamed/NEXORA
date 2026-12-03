import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { FilterQuery, Types } from 'mongoose';
import { Role } from '../../../common/enums/role.enum';
import { escapeRegex } from '../../../common/utils/escape-regex.util';
import { createSlug } from '../../../common/utils/slug.util';
import { RequestUser } from '../../../common/types/request-user';
import { StoredImage } from '../../../database/stored-image.schema';
import { CacheService } from '../../../shared/cache.service';
import { CloudService } from '../../../shared/cloud.service';
import { BrandRepository } from '../brand/brand.repository';
import { Brand } from '../brand/brand.schema';
import { CategoryRepository } from '../category/category.repository';
import { Category } from '../category/category.schema';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductQueryDto, ProductSort } from './dto/product-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { productPopulation, ProductRepository } from './product.repository';
import { Product, ProductDocument } from './product.schema';

interface PopulatedUser {
  id: string;
  firstName: string;
  lastName: string;
}

const sortOptions: Record<ProductSort, Record<string, 1 | -1>> = {
  [ProductSort.Newest]: { createdAt: -1 },
  [ProductSort.PriceAsc]: { finalPrice: 1 },
  [ProductSort.PriceDesc]: { finalPrice: -1 },
  [ProductSort.Rating]: { ratingAverage: -1, ratingCount: -1 },
  [ProductSort.Popular]: { sold: -1 },
};

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly brandRepository: BrandRepository,
    private readonly cloudService: CloudService,
    private readonly cacheService: CacheService,
  ) {}

  async create(dto: CreateProductDto, files: Express.Multer.File[], user: RequestUser) {
    if (files.length === 0) {
      throw new BadRequestException('At least one product image is required');
    }
    await this.assertReferencesExist(dto.category, dto.brand);

    const images = await this.uploadImages(files, user.id);
    try {
      const product = await this.productRepository.create({
        name: dto.name,
        slug: this.buildSlug(dto.name),
        description: dto.description,
        price: dto.price,
        discountPercent: dto.discountPercent ?? 0,
        stock: dto.stock,
        images,
        attributes: dto.attributes ?? [],
        category: new Types.ObjectId(dto.category),
        brand: new Types.ObjectId(dto.brand),
        seller: new Types.ObjectId(user.id),
      });
      await this.cacheService.invalidate('catalog');
      return this.getById(product.id as string);
    } catch (error) {
      await this.deleteImages(images);
      throw error;
    }
  }

  async update(id: string, dto: UpdateProductDto, files: Express.Multer.File[], user: RequestUser) {
    const product = await this.findExisting(id);
    this.assertCanManage(product, user);

    if (dto.category || dto.brand) {
      await this.assertReferencesExist(
        dto.category ?? product.category.toString(),
        dto.brand ?? product.brand.toString(),
      );
    }

    const { name, description, price, discountPercent, stock, attributes } = dto;
    const changes = Object.fromEntries(
      Object.entries({ name, description, price, discountPercent, stock, attributes }).filter(
        ([, value]) => value !== undefined,
      ),
    );
    product.set(changes);
    if (name !== undefined) {
      product.slug = this.buildSlug(name);
    }
    if (dto.category) {
      product.category = new Types.ObjectId(dto.category);
    }
    if (dto.brand) {
      product.brand = new Types.ObjectId(dto.brand);
    }

    const previousImages = [...product.images];
    const newImages = files.length > 0 ? await this.uploadImages(files, product.seller.toString()) : [];
    if (newImages.length > 0) {
      product.images = newImages;
    }

    try {
      await product.save();
    } catch (error) {
      await this.deleteImages(newImages);
      throw error;
    }

    if (newImages.length > 0) {
      await this.deleteImages(previousImages);
    }
    await this.cacheService.invalidate('catalog');
    return this.getById(id);
  }

  async remove(id: string, user: RequestUser) {
    const product = await this.findExisting(id);
    this.assertCanManage(product, user);

    await this.productRepository.deleteById(id);
    await this.deleteImages(product.images);
    await this.cacheService.invalidate('catalog');
    return { message: 'Product deleted' };
  }

  async list(query: ProductQueryDto) {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException('minPrice cannot be greater than maxPrice');
    }

    const filter = await this.buildFilter(query);
    const result = await this.productRepository.paginate(filter, {
      page: query.page,
      limit: query.limit,
      sort: sortOptions[query.sort ?? ProductSort.Newest],
      populate: productPopulation,
    });
    return { ...result, items: result.items.map((product) => this.toResponse(product)) };
  }

  async getById(id: string) {
    const product = await this.productRepository.findDetailedById(id);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return this.toResponse(product);
  }

  async getRelated(id: string) {
    const product = await this.findExisting(id);
    const result = await this.productRepository.paginate(
      { category: product.category, _id: { $ne: product._id } },
      { page: 1, limit: 8, sort: { sold: -1 }, populate: productPopulation },
    );
    return result.items.map((related) => this.toResponse(related));
  }

  private async buildFilter(query: ProductQueryDto): Promise<FilterQuery<Product>> {
    const filter: FilterQuery<Product> = {};

    if (query.search) {
      const pattern = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ name: pattern }, { description: pattern }];
    }
    if (query.category) {
      const categoryIds = await this.categoryRepository.findIdsWithChildren(query.category);
      filter.category = { $in: categoryIds.map((categoryId) => new Types.ObjectId(categoryId)) };
    }
    if (query.brand) {
      filter.brand = new Types.ObjectId(query.brand);
    }
    if (query.seller) {
      filter.seller = new Types.ObjectId(query.seller);
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.finalPrice = {
        ...(query.minPrice !== undefined && { $gte: query.minPrice }),
        ...(query.maxPrice !== undefined && { $lte: query.maxPrice }),
      };
    }
    if (query.minRating !== undefined) {
      filter.ratingAverage = { $gte: query.minRating };
    }
    if (query.inStock) {
      filter.stock = { $gt: 0 };
    }
    return filter;
  }

  private async assertReferencesExist(categoryId: string, brandId: string) {
    const [category, brand] = await Promise.all([
      this.categoryRepository.findById(categoryId),
      this.brandRepository.findById(brandId),
    ]);
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }
  }

  private assertCanManage(product: ProductDocument, user: RequestUser) {
    if (user.role !== Role.Admin && product.seller.toString() !== user.id) {
      throw new ForbiddenException('You can only manage your own products');
    }
  }

  private async uploadImages(files: Express.Multer.File[], sellerId: string): Promise<StoredImage[]> {
    const results = await Promise.allSettled(
      files.map((file) =>
        this.cloudService.uploadImage(file.path, `ecommerce/products/${sellerId}`),
      ),
    );

    const uploaded = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );
    const failure = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    if (failure) {
      await this.deleteImages(uploaded);
      throw failure.reason;
    }
    return uploaded;
  }

  private async deleteImages(images: StoredImage[]) {
    await Promise.all(images.map((image) => this.cloudService.deleteImage(image.publicId)));
  }

  private buildSlug(name: string): string {
    const suffix = this.randomSuffix();
    return `${createSlug(name)}-${suffix}`;
  }

  private randomSuffix(): string {
    return randomBytes(3).toString('hex');
  }

  private async findExisting(id: string): Promise<ProductDocument> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  private toResponse(product: ProductDocument) {
    const category = product.category as unknown as (Category & { id: string }) | null;
    const brand = product.brand as unknown as (Brand & { id: string }) | null;
    const seller = product.seller as unknown as PopulatedUser | null;

    return {
      id: product.id as string,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      discountPercent: product.discountPercent,
      finalPrice: product.finalPrice,
      stock: product.stock,
      inStock: product.stock > 0,
      sold: product.sold,
      images: product.images.map((image) => image.url),
      attributes: product.attributes.map((attribute) => ({
        name: attribute.name,
        values: attribute.values,
      })),
      category: category ? { id: category.id, name: category.name, slug: category.slug } : null,
      brand: brand
        ? { id: brand.id, name: brand.name, slug: brand.slug, logo: brand.logo?.url ?? null }
        : null,
      seller: seller
        ? { id: seller.id, firstName: seller.firstName, lastName: seller.lastName }
        : null,
      ratingAverage: product.ratingAverage,
      ratingCount: product.ratingCount,
      createdAt: product.createdAt,
    };
  }
}
