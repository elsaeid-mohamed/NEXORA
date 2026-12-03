import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { getRequest } from '../utils/request.util';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!getRequest(context).user) {
      throw new UnauthorizedException('Authentication required');
    }
    return true;
  }
}
