import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Auth } from '../../common/decorators/auth.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { RequestUser } from '../../common/types/request-user';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderService } from './order.service';
import { PaymentService } from './payment.service';

@Controller('orders')
@Auth()
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly paymentService: PaymentService,
  ) {}

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateOrderDto) {
    return this.orderService.create(user, dto);
  }

  @Get()
  listMine(@CurrentUser('id') userId: string, @Query() query: OrderQueryDto) {
    return this.orderService.listMine(userId, query);
  }

  @Get('seller')
  @Auth(Role.Seller, Role.Admin)
  listForSeller(@CurrentUser('id') sellerId: string, @Query() query: OrderQueryDto) {
    return this.orderService.listForSeller(sellerId, query);
  }

  @Get('all')
  @Auth(Role.Admin)
  listAll(@Query() query: OrderQueryDto) {
    return this.orderService.listAll(query);
  }

  @Get(':id')
  getOne(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: RequestUser) {
    return this.orderService.getById(id, user);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: RequestUser,
    @Body() dto: CancelOrderDto,
  ) {
    return this.orderService.cancel(id, user, dto.reason);
  }

  @Patch(':id/status')
  @Auth(Role.Admin)
  updateStatus(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orderService.updateStatus(id, dto.status);
  }

  @Post(':id/checkout')
  @HttpCode(HttpStatus.OK)
  checkout(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: RequestUser) {
    return this.paymentService.createCheckoutSession(id, user);
  }

  @Post(':id/payment-intent')
  @HttpCode(HttpStatus.OK)
  paymentIntent(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: RequestUser) {
    return this.paymentService.createPaymentIntent(id, user);
  }

  @Post(':id/confirm-payment')
  @HttpCode(HttpStatus.OK)
  confirmPayment(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: RequestUser) {
    return this.paymentService.confirmPayment(id, user);
  }
}
