import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module';
import { CatalogModule } from '../catalog/catalog.module';
import { CouponModule } from '../coupon/coupon.module';
import { UserModule } from '../user/user.module';
import { OrderExpirationService } from './order-expiration.service';
import { OrderRepositoryModule } from './order-repository.module';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { PaymentService } from './payment.service';
import { StripeWebhookController } from './stripe-webhook.controller';

@Module({
  imports: [
    OrderRepositoryModule,
    CartModule,
    CatalogModule,
    CouponModule,
    UserModule,
  ],
  controllers: [OrderController, StripeWebhookController],
  providers: [OrderService, PaymentService, OrderExpirationService],
  exports: [OrderService],
})
export class OrderModule {}
