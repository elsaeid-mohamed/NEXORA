import { applyDecorators, SetMetadata, UseInterceptors } from '@nestjs/common';
import { CacheInterceptor } from '../interceptors/cache.interceptor';

export const CACHE_OPTIONS_KEY = 'cache-options';

export interface CacheOptions {
  namespace: string;
  ttlInSeconds: number;
}

export const Cacheable = (namespace: string, ttlInSeconds = 60) =>
  applyDecorators(
    SetMetadata(CACHE_OPTIONS_KEY, { namespace, ttlInSeconds } satisfies CacheOptions),
    UseInterceptors(CacheInterceptor),
  );
