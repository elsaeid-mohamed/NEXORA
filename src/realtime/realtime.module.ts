import { Global, Module } from '@nestjs/common';
import { OrderRepositoryModule } from '../modules/order/order-repository.module';
import { UserModule } from '../modules/user/user.module';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeService } from './realtime.service';

@Global()
@Module({
  imports: [UserModule, OrderRepositoryModule],
  providers: [RealtimeGateway, RealtimeService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
