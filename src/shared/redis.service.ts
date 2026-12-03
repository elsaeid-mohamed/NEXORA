import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;
  private readonly logger = new Logger(RedisService.name);

  constructor(config: ConfigService) {
    this.client = new Redis(config.getOrThrow<string>('REDIS_URL'), {
      maxRetriesPerRequest: 3,
    });
    this.client.on('connect', () => this.logger.log('Redis connected'));
    this.client.on('error', (error) => this.logger.error(error.message));
  }

  async set(key: string, value: string, ttlInSeconds?: number): Promise<void> {
    if (ttlInSeconds) {
      await this.client.set(key, value, 'EX', ttlInSeconds);
      return;
    }
    await this.client.set(key, value);
  }

  async setIfNotExists(key: string, value: string, ttlInSeconds: number): Promise<boolean> {
    const result = await this.client.set(key, value, 'EX', ttlInSeconds, 'NX');
    return result === 'OK';
  }

  get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length > 0) {
      await this.client.del(...keys);
    }
  }

  async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }

  incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  async expire(key: string, ttlInSeconds: number): Promise<void> {
    await this.client.expire(key, ttlInSeconds);
  }

  async onModuleDestroy() {
    await this.client.quit();
  }
}
