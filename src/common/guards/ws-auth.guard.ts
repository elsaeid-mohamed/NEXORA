import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { AuthenticatorService } from '../../modules/user/authenticator.service';

@Injectable()
export class WsAuthGuard implements CanActivate {
  constructor(private readonly authenticator: AuthenticatorService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<Socket>();
    const token = client.data.token as string | undefined;
    if (!token) {
      throw new WsException('Unauthorized');
    }

    try {
      client.data.user = await this.authenticator.authenticate(token);
    } catch {
      throw new WsException('Unauthorized');
    }
    return true;
  }
}
