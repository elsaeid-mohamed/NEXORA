import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

export const userRoom = (userId: string) => `user:${userId}`;
export const orderRoom = (orderId: string) => `order:${orderId}`;
export const sessionRoom = (sessionId: string) => `session:${sessionId}`;
export const ADMIN_ROOM = 'role:admin';

@Injectable()
export class RealtimeService {
  private server: Server | null = null;
  private readonly logger = new Logger(RealtimeService.name);

  attachServer(server: Server) {
    this.server = server;
  }

  emit(rooms: string[], event: string, payload: unknown) {
    try {
      this.server?.to(rooms).emit(event, payload);
    } catch (error) {
      this.logger.warn(error instanceof Error ? error.message : String(error));
    }
  }

  disconnectSession(sessionId: string) {
    try {
      this.server?.in(sessionRoom(sessionId)).disconnectSockets(true);
    } catch (error) {
      this.logger.warn(error instanceof Error ? error.message : String(error));
    }
  }
}
