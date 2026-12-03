import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CacheService } from '../../shared/cache.service';
import { CACHE_OPTIONS_KEY, CacheOptions } from '../decorators/cacheable.decorator';

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly cacheService: CacheService,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const options = this.reflector.get<CacheOptions | undefined>(
      CACHE_OPTIONS_KEY,
      context.getHandler(),
    );
    if (context.getType() !== 'http' || !options) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<Request>();
    if (request.method !== 'GET') {
      return next.handle();
    }

    const key = await this.cacheService.buildKey(options.namespace, request.originalUrl);
    const cached = await this.cacheService.get<unknown>(key);
    if (cached !== null) {
      return of(cached);
    }

    return next.handle().pipe(
      tap((data: unknown) => {
        void this.cacheService.set(key, data, options.ttlInSeconds);
      }),
    );
  }
}
