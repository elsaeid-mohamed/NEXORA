import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CacheService } from './cache.service';
import { CloudService } from './cloud.service';
import { EmailService } from './email.service';
import { RedisService } from './redis.service';
import { SecurityService } from './security.service';
import { StripeService } from './stripe.service';
import { TokenService } from './token.service';

@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [
    RedisService,
    SecurityService,
    TokenService,
    EmailService,
    CloudService,
    CacheService,
    StripeService,
  ],
  exports: [
    RedisService,
    SecurityService,
    TokenService,
    EmailService,
    CloudService,
    CacheService,
    StripeService,
  ],
})
export class SharedModule {}
