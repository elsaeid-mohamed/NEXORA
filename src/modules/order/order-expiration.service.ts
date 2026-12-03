import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RedisService } from '../../shared/redis.service';
import { OrderService } from './order.service';

const LOCK_TTL_IN_SECONDS = 9 * 60;

@Injectable()
export class OrderExpirationService {
  private readonly paymentWindowInMinutes: number;
  private readonly logger = new Logger(OrderExpirationService.name);

  constructor(
    private readonly orderService: OrderService,
    private readonly redisService: RedisService,
    config: ConfigService,
  ) {
    this.paymentWindowInMinutes = Number(config.get('ORDER_PAYMENT_WINDOW_MINUTES', 30));
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async cancelExpiredOrders(): Promise<void> {
    const hasLock = await this.redisService.setIfNotExists(
      'lock:expire-unpaid-orders',
      '1',
      LOCK_TTL_IN_SECONDS,
    );
    if (!hasLock) {
      return;
    }

    const cancelledCount = await this.orderService.expireUnpaidCardOrders(this.paymentWindowInMinutes);
    if (cancelledCount > 0) {
      this.logger.log(`Cancelled ${cancelledCount} unpaid card orders`);
    }
  }
}
