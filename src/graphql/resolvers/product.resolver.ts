import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { ProductService } from '../../modules/catalog/product/product.service';
import { ProductFilterInput } from '../inputs/product-filter.input';
import { ProductPageType, ProductType } from '../types/product.type';

@Resolver(() => ProductType)
export class ProductResolver {
  constructor(private readonly productService: ProductService) {}

  @Query(() => ProductPageType, { name: 'products' })
  products(
    @Args('filter', { type: () => ProductFilterInput, nullable: true, defaultValue: {} })
    filter: ProductFilterInput,
  ) {
    return this.productService.list(filter);
  }

  @Query(() => ProductType, { name: 'product' })
  product(@Args('id', { type: () => ID }, ParseObjectIdPipe) id: string) {
    return this.productService.getById(id);
  }

  @Query(() => [ProductType], { name: 'relatedProducts' })
  relatedProducts(@Args('id', { type: () => ID }, ParseObjectIdPipe) id: string) {
    return this.productService.getRelated(id);
  }
}
