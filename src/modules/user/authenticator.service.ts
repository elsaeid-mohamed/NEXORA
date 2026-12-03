import { Injectable, UnauthorizedException } from '@nestjs/common';
import { RequestUser } from '../../common/types/request-user';
import { TokenService } from '../../shared/token.service';
import { UserRepository } from './user.repository';

@Injectable()
export class AuthenticatorService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly userRepository: UserRepository,
  ) {}

  async authenticate(token: string): Promise<RequestUser> {
    const payload = await this.tokenService.verifyAccessToken(token);
    const sessionIsActive = await this.tokenService.hasSession(payload.sub, payload.sid);
    if (!sessionIsActive) {
      throw new UnauthorizedException('Session has expired, please log in again');
    }

    const user = await this.userRepository.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Account no longer exists');
    }
    if (this.tokenService.isIssuedBefore(payload.iat, user.changeCredentialsTime)) {
      throw new UnauthorizedException('Credentials were changed, please log in again');
    }

    return { id: user.id as string, email: user.email, role: user.role, sessionId: payload.sid };
  }
}
