import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { BrandService } from '../../modules/catalog/brand/brand.service';
import { CategoryService } from '../../modules/catalog/category/category.service';
import { CategoryArgs, PaginationArgs } from '../inputs/pagination.args';
import { BrandPageType, BrandType } from '../types/brand.type';
import { CategoryPageType, CategoryType } from '../types/category.type';

@Resolver()
export class CatalogResolver {
  constructor(
    private readonly categoryService: CategoryService,
    private readonly brandService: BrandService,
  ) {}

  @Query(() => CategoryPageType, { name: 'categories' })
  categories(@Args() args: CategoryArgs) {
    return this.categoryService.list(args);
  }

  @Query(() => CategoryType, { name: 'category' })
  category(@Args('id', { type: () => ID }, ParseObjectIdPipe) id: string) {
    return this.categoryService.getById(id);
  }

  @Query(() => BrandPageType, { name: 'brands' })
  brands(@Args() args: PaginationArgs) {
    return this.brandService.list(args);
  }

  @Query(() => BrandType, { name: 'brand' })
  brand(@Args('id', { type: () => ID }, ParseObjectIdPipe) id: string) {
    return this.brandService.getById(id);
  }
}
