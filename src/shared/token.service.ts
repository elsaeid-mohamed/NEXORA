import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from '../common/enums/role.enum';
import { RedisService } from './redis.service';
import { SecurityService } from './security.service';

export interface TokenPayload {
  sub: string;
  role: Role;
  sid: string;
  iat: number;
  exp: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class TokenService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessMinutes: number;
  private readonly refreshDays: number;

  constructor(
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
    private readonly securityService: SecurityService,
    config: ConfigService,
  ) {
    this.accessSecret = config.getOrThrow<string>('ACCESS_TOKEN_SECRET');
    this.refreshSecret = config.getOrThrow<string>('REFRESH_TOKEN_SECRET');
    this.accessMinutes = Number(config.get('ACCESS_TOKEN_EXPIRES_MINUTES', 15));
    this.refreshDays = Number(config.get('REFRESH_TOKEN_EXPIRES_DAYS', 7));
  }

  async issueTokens(userId: string, role: Role): Promise<TokenPair> {
    const sessionId = this.securityService.generateId();
    await this.redisService.set(
      this.sessionKey(userId, sessionId),
      '1',
      this.refreshDays * 24 * 60 * 60,
    );

    const payload = { sub: userId, role, sid: sessionId };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.accessSecret,
        expiresIn: this.accessMinutes * 60,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.refreshSecret,
        expiresIn: this.refreshDays * 24 * 60 * 60,
      }),
    ]);
    return { accessToken, refreshToken };
  }

  verifyAccessToken(token: string): Promise<TokenPayload> {
    return this.verify(token, this.accessSecret);
  }

  verifyRefreshToken(token: string): Promise<TokenPayload> {
    return this.verify(token, this.refreshSecret);
  }

  hasSession(userId: string, sessionId: string): Promise<boolean> {
    return this.redisService.exists(this.sessionKey(userId, sessionId));
  }

  revokeSession(userId: string, sessionId: string): Promise<void> {
    return this.redisService.del(this.sessionKey(userId, sessionId));
  }

  isIssuedBefore(issuedAtInSeconds: number, changeTime?: Date): boolean {
    if (!changeTime) {
      return false;
    }
    return issuedAtInSeconds < Math.floor(changeTime.getTime() / 1000);
  }

  private async verify(token: string, secret: string): Promise<TokenPayload> {
    try {
      return await this.jwtService.verifyAsync<TokenPayload>(token, { secret });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private sessionKey(userId: string, sessionId: string): string {
    return `session:${userId}:${sessionId}`;
  }
}
