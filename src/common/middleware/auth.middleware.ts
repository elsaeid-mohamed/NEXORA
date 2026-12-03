import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { AuthenticatorService } from '../../modules/user/authenticator.service';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private readonly authenticator: AuthenticatorService) {}

  async use(request: Request, _response: Response, next: NextFunction) {
    const header = request.headers.authorization;
    if (!header) {
      return next();
    }

    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Invalid authorization header');
    }

    request.user = await this.authenticator.authenticate(token);
    next();
  }
}
