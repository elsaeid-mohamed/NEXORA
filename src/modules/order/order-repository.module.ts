import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OrderRepository } from './order.repository';
import { Order, OrderSchema } from './order.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }])],
  providers: [OrderRepository],
  exports: [OrderRepository],
})
export class OrderRepositoryModule {}
