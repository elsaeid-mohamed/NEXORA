import { Module } from '@nestjs/common';
import { CartModule } from '../modules/cart/cart.module';
import { CatalogModule } from '../modules/catalog/catalog.module';
import { UserModule } from '../modules/user/user.module';
import { CartResolver } from './resolvers/cart.resolver';
import { CatalogResolver } from './resolvers/catalog.resolver';
import { ProductResolver } from './resolvers/product.resolver';
import { UserResolver } from './resolvers/user.resolver';
import './types/enums';

@Module({
  imports: [CatalogModule, CartModule, UserModule],
  providers: [ProductResolver, CatalogResolver, UserResolver, CartResolver],
})
export class GraphqlApiModule {}
