import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Auth } from '../../../common/decorators/auth.decorator';
import { Cacheable } from '../../../common/decorators/cacheable.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Role } from '../../../common/enums/role.enum';
import { UploadCleanupInterceptor } from '../../../common/interceptors/upload-cleanup.interceptor';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { CategoryService } from './category.service';
import { CategoryQueryDto } from './dto/category-query.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  @Auth(Role.Admin)
  @UseInterceptors(FileInterceptor('image'), UploadCleanupInterceptor)
  create(
    @Body() dto: CreateCategoryDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser('id') adminId: string,
  ) {
    return this.categoryService.create(dto, file, adminId);
  }

  @Get()
  @Cacheable('catalog')
  list(@Query() query: CategoryQueryDto) {
    return this.categoryService.list(query);
  }

  @Get(':id')
  @Cacheable('catalog')
  getOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.categoryService.getById(id);
  }

  @Patch(':id')
  @Auth(Role.Admin)
  @UseInterceptors(FileInterceptor('image'), UploadCleanupInterceptor)
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateCategoryDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.categoryService.update(id, dto, file);
  }

  @Delete(':id')
  @Auth(Role.Admin)
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.categoryService.remove(id);
  }
}
