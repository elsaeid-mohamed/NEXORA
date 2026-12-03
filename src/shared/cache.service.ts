import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from './redis.service';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(private readonly redisService: RedisService) {}

  async buildKey(namespace: string, identifier: string): Promise<string> {
    const version = (await this.safely(() => this.redisService.get(this.versionKey(namespace)))) ?? '0';
    return `cache:${namespace}:${version}:${identifier}`;
  }

  async get<T>(key: string): Promise<T | null> {
    const cached = await this.safely(() => this.redisService.get(key));
    return cached === null || cached === undefined ? null : (JSON.parse(cached) as T);
  }

  async set(key: string, value: unknown, ttlInSeconds: number): Promise<void> {
    await this.safely(() => this.redisService.set(key, JSON.stringify(value), ttlInSeconds));
  }

  async invalidate(namespace: string): Promise<void> {
    await this.safely(() => this.redisService.incr(this.versionKey(namespace)));
  }

  private versionKey(namespace: string): string {
    return `cache:version:${namespace}`;
  }

  private async safely<R>(operation: () => Promise<R>): Promise<R | null> {
    try {
      return await operation();
    } catch (error) {
      this.logger.warn(error instanceof Error ? error.message : String(error));
      return null;
    }
  }
}
