import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { createSlug } from '../../../common/utils/slug.util';
import { CacheService } from '../../../shared/cache.service';
import { CloudService } from '../../../shared/cloud.service';
import { ProductRepository } from '../product/product.repository';
import { CategoryRepository } from './category.repository';
import { CategoryDocument } from './category.schema';
import { CategoryQueryDto } from './dto/category-query.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly productRepository: ProductRepository,
    private readonly cloudService: CloudService,
    private readonly cacheService: CacheService,
  ) {}

  async create(dto: CreateCategoryDto, file: Express.Multer.File | undefined, adminId: string) {
    const parent = dto.parent ? await this.findExisting(dto.parent) : null;
    if (parent?.parent) {
      throw new BadRequestException('Subcategories cannot have their own subcategories');
    }

    const slug = this.buildSlug(dto.name, parent);
    await this.assertAvailable(slug, dto.name, parent?.id);

    const image = file
      ? await this.cloudService.uploadImage(file.path, 'ecommerce/categories')
      : undefined;
    try {
      const category = await this.categoryRepository.create({
        name: dto.name,
        slug,
        image,
        parent: parent ? parent._id : null,
        createdBy: new Types.ObjectId(adminId),
      });
      await this.cacheService.invalidate('catalog');
      return this.toResponse(category);
    } catch (error) {
      if (image) {
        await this.cloudService.deleteImage(image.publicId);
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateCategoryDto, file: Express.Multer.File | undefined) {
    const category = await this.findExisting(id);

    if (dto.name !== undefined) {
      const parent = category.parent ? await this.findExisting(category.parent.toString()) : null;
      const slug = this.buildSlug(dto.name, parent);
      await this.assertAvailable(slug, dto.name, parent?.id, id);
      category.name = dto.name;
      category.slug = slug;
    }

    const previousImage = category.image;
    const newImage = file
      ? await this.cloudService.uploadImage(file.path, 'ecommerce/categories')
      : undefined;
    if (newImage) {
      category.image = newImage;
    }

    try {
      await category.save();
    } catch (error) {
      if (newImage) {
        await this.cloudService.deleteImage(newImage.publicId);
      }
      throw error;
    }

    if (newImage && previousImage) {
      await this.cloudService.deleteImage(previousImage.publicId);
    }
    await this.cacheService.invalidate('catalog');
    return this.toResponse(category);
  }

  async remove(id: string) {
    const category = await this.findExisting(id);
    if (await this.categoryRepository.exists({ parent: category._id })) {
      throw new ConflictException('Category has subcategories and cannot be deleted');
    }
    if (await this.productRepository.exists({ category: category._id })) {
      throw new ConflictException('Category has products and cannot be deleted');
    }

    await this.categoryRepository.deleteById(id);
    if (category.image) {
      await this.cloudService.deleteImage(category.image.publicId);
    }
    await this.cacheService.invalidate('catalog');
    return { message: 'Category deleted' };
  }

  async list(query: CategoryQueryDto) {
    const filter = query.parent ? { parent: new Types.ObjectId(query.parent) } : {};
    const result = await this.categoryRepository.paginate(filter, {
      page: query.page,
      limit: query.limit,
      sort: { name: 1 },
    });
    return { ...result, items: result.items.map((category) => this.toResponse(category)) };
  }

  async getById(id: string) {
    const category = await this.findExisting(id);
    const children = await this.categoryRepository.findChildren(id);
    return {
      ...this.toResponse(category),
      children: children.map((child) => this.toResponse(child)),
    };
  }

  private buildSlug(name: string, parent: CategoryDocument | null): string {
    const slug = createSlug(name);
    return parent ? `${parent.slug}-${slug}` : slug;
  }

  private async assertAvailable(
    slug: string,
    name: string,
    parentId: string | undefined,
    excludedId?: string,
  ) {
    const sameSlug = await this.categoryRepository.findOne({ slug });
    const sameName = await this.categoryRepository.findOne({
      name,
      parent: parentId ? new Types.ObjectId(parentId) : null,
    });
    const conflict = [sameSlug, sameName].find((found) => found && found.id !== excludedId);
    if (conflict) {
      throw new ConflictException('Category already exists');
    }
  }

  private async findExisting(id: string): Promise<CategoryDocument> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  private toResponse(category: CategoryDocument) {
    return {
      id: category.id as string,
      name: category.name,
      slug: category.slug,
      image: category.image?.url ?? null,
      parent: category.parent ? category.parent.toString() : null,
      createdAt: category.createdAt,
    };
  }
}
