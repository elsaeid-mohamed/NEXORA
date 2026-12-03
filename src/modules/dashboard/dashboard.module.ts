import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { OrderRepositoryModule } from '../order/order-repository.module';
import { UserModule } from '../user/user.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [UserModule, CatalogModule, OrderRepositoryModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
