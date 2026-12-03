import { Logger, UseGuards, ValidationPipe } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Role } from '../common/enums/role.enum';
import { WsAuthGuard } from '../common/guards/ws-auth.guard';
import { RequestUser } from '../common/types/request-user';
import { OrderRepository } from '../modules/order/order.repository';
import { AuthenticatorService } from '../modules/user/authenticator.service';
import { TrackOrderDto } from './dto/track-order.dto';
import {
  ADMIN_ROOM,
  orderRoom,
  RealtimeService,
  sessionRoom,
  userRoom,
} from './realtime.service';

const messageValidation = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true });

@WebSocketGateway({ namespace: 'notifications' })
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer()
  private server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly authenticator: AuthenticatorService,
    private readonly orderRepository: OrderRepository,
  ) {}

  afterInit(server: Server) {
    this.realtimeService.attachServer(server);
  }

  async handleConnection(client: Socket) {
    const token = this.extractToken(client);
    try {
      if (!token) {
        throw new WsException('Unauthorized');
      }
      const user = await this.authenticator.authenticate(token);
      client.data.token = token;
      client.data.user = user;

      await client.join([userRoom(user.id), sessionRoom(user.sessionId)]);
      if (user.role === Role.Admin) {
        await client.join(ADMIN_ROOM);
      }
      client.emit('connected', { userId: user.id, role: user.role });
    } catch {
      client.emit('exception', { message: 'Unauthorized' });
      client.disconnect(true);
    }
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage('orders:track')
  async trackOrder(
    @ConnectedSocket() client: Socket,
    @MessageBody(messageValidation) dto: TrackOrderDto,
  ) {
    const user = client.data.user as RequestUser;
    const order = await this.orderRepository.findById(dto.orderId);
    if (!order || (user.role !== Role.Admin && order.user.toString() !== user.id)) {
      throw new WsException('Order not found');
    }

    await client.join(orderRoom(dto.orderId));
    return { tracking: true, orderId: dto.orderId, status: order.status };
  }

  @UseGuards(WsAuthGuard)
  @SubscribeMessage('orders:untrack')
  async untrackOrder(
    @ConnectedSocket() client: Socket,
    @MessageBody(messageValidation) dto: TrackOrderDto,
  ) {
    await client.leave(orderRoom(dto.orderId));
    return { tracking: false, orderId: dto.orderId };
  }

  private extractToken(client: Socket): string | undefined {
    const authToken = client.handshake.auth?.token as string | undefined;
    if (authToken) {
      return authToken;
    }
    const header = client.handshake.headers.authorization;
    const [scheme, token] = header?.split(' ') ?? [];
    return scheme === 'Bearer' ? token : undefined;
  }
}
