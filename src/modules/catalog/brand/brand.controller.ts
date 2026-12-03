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
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Role } from '../../../common/enums/role.enum';
import { UploadCleanupInterceptor } from '../../../common/interceptors/upload-cleanup.interceptor';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { BrandService } from './brand.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

@Controller('brands')
export class BrandController {
  constructor(private readonly brandService: BrandService) {}

  @Post()
  @Auth(Role.Admin)
  @UseInterceptors(FileInterceptor('logo'), UploadCleanupInterceptor)
  create(
    @Body() dto: CreateBrandDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser('id') adminId: string,
  ) {
    return this.brandService.create(dto, file, adminId);
  }

  @Get()
  @Cacheable('catalog')
  list(@Query() query: PaginationQueryDto) {
    return this.brandService.list(query);
  }

  @Get(':id')
  @Cacheable('catalog')
  getOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.brandService.getById(id);
  }

  @Patch(':id')
  @Auth(Role.Admin)
  @UseInterceptors(FileInterceptor('logo'), UploadCleanupInterceptor)
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateBrandDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.brandService.update(id, dto, file);
  }

  @Delete(':id')
  @Auth(Role.Admin)
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.brandService.remove(id);
  }
}
