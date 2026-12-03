import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Auth } from '../../../common/decorators/auth.decorator';
import { Cacheable } from '../../../common/decorators/cacheable.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Role } from '../../../common/enums/role.enum';
import { UploadCleanupInterceptor } from '../../../common/interceptors/upload-cleanup.interceptor';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { RequestUser } from '../../../common/types/request-user';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductService } from './product.service';

const MAX_PRODUCT_IMAGES = 5;

@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @Auth(Role.Seller, Role.Admin)
  @UseInterceptors(FilesInterceptor('images', MAX_PRODUCT_IMAGES), UploadCleanupInterceptor)
  create(
    @Body() dto: CreateProductDto,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @CurrentUser() user: RequestUser,
  ) {
    return this.productService.create(dto, files ?? [], user);
  }

  @Get()
  @Cacheable('catalog')
  list(@Query() query: ProductQueryDto) {
    return this.productService.list(query);
  }

  @Get(':id')
  @Cacheable('catalog')
  getOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.productService.getById(id);
  }

  @Get(':id/related')
  @Cacheable('catalog')
  getRelated(@Param('id', ParseObjectIdPipe) id: string) {
    return this.productService.getRelated(id);
  }

  @Patch(':id')
  @Auth(Role.Seller, Role.Admin)
  @UseInterceptors(FilesInterceptor('images', MAX_PRODUCT_IMAGES), UploadCleanupInterceptor)
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateProductDto,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @CurrentUser() user: RequestUser,
  ) {
    return this.productService.update(id, dto, files ?? [], user);
  }

  @Delete(':id')
  @Auth(Role.Seller, Role.Admin)
  remove(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: RequestUser) {
    return this.productService.remove(id, user);
  }
}
