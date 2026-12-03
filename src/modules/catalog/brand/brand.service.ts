import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { createSlug } from '../../../common/utils/slug.util';
import { CacheService } from '../../../shared/cache.service';
import { CloudService } from '../../../shared/cloud.service';
import { ProductRepository } from '../product/product.repository';
import { BrandRepository } from './brand.repository';
import { BrandDocument } from './brand.schema';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

@Injectable()
export class BrandService {
  constructor(
    private readonly brandRepository: BrandRepository,
    private readonly productRepository: ProductRepository,
    private readonly cloudService: CloudService,
    private readonly cacheService: CacheService,
  ) {}

  async create(dto: CreateBrandDto, file: Express.Multer.File | undefined, adminId: string) {
    const slug = createSlug(dto.name);
    await this.assertAvailable(slug);

    const logo = file
      ? await this.cloudService.uploadImage(file.path, 'ecommerce/brands')
      : undefined;
    try {
      const brand = await this.brandRepository.create({
        name: dto.name,
        slug,
        logo,
        createdBy: new Types.ObjectId(adminId),
      });
      await this.cacheService.invalidate('catalog');
      return this.toResponse(brand);
    } catch (error) {
      if (logo) {
        await this.cloudService.deleteImage(logo.publicId);
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateBrandDto, file: Express.Multer.File | undefined) {
    const brand = await this.findExisting(id);

    if (dto.name !== undefined) {
      const slug = createSlug(dto.name);
      await this.assertAvailable(slug, id);
      brand.name = dto.name;
      brand.slug = slug;
    }

    const previousLogo = brand.logo;
    const newLogo = file
      ? await this.cloudService.uploadImage(file.path, 'ecommerce/brands')
      : undefined;
    if (newLogo) {
      brand.logo = newLogo;
    }

    try {
      await brand.save();
    } catch (error) {
      if (newLogo) {
        await this.cloudService.deleteImage(newLogo.publicId);
      }
      throw error;
    }

    if (newLogo && previousLogo) {
      await this.cloudService.deleteImage(previousLogo.publicId);
    }
    await this.cacheService.invalidate('catalog');
    return this.toResponse(brand);
  }

  async remove(id: string) {
    const brand = await this.findExisting(id);
    if (await this.productRepository.exists({ brand: brand._id })) {
      throw new ConflictException('Brand has products and cannot be deleted');
    }

    await this.brandRepository.deleteById(id);
    if (brand.logo) {
      await this.cloudService.deleteImage(brand.logo.publicId);
    }
    await this.cacheService.invalidate('catalog');
    return { message: 'Brand deleted' };
  }

  async list(query: PaginationQueryDto) {
    const result = await this.brandRepository.paginate({}, query);
    return { ...result, items: result.items.map((brand) => this.toResponse(brand)) };
  }

  async getById(id: string) {
    return this.toResponse(await this.findExisting(id));
  }

  private async assertAvailable(slug: string, excludedId?: string) {
    const existing = await this.brandRepository.findOne({ slug });
    if (existing && existing.id !== excludedId) {
      throw new ConflictException('Brand already exists');
    }
  }

  private async findExisting(id: string): Promise<BrandDocument> {
    const brand = await this.brandRepository.findById(id);
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }
    return brand;
  }

  private toResponse(brand: BrandDocument) {
    return {
      id: brand.id as string,
      name: brand.name,
      slug: brand.slug,
      logo: brand.logo?.url ?? null,
      createdAt: brand.createdAt,
    };
  }
}
