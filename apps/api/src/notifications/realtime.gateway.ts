import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
// Imported for its side effect too: it loads .env before the decorator below reads WEB_ORIGIN.
import '../config.js';
import { ACCESS_COOKIE, parseCookies, TokensService } from '../common/tokens.service.js';

export type RealtimeEvent = 'notification' | 'message' | 'booking';

/**
 * One Socket.IO endpoint for everything live: notifications, chat messages
 * and booking status changes. Clients only listen; they send through REST.
 */
@WebSocketGateway({
  cors: { origin: (process.env['WEB_ORIGIN'] ?? 'http://localhost:3000').split(','), credentials: true },
})
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer()
  private server?: Server;

  constructor(private readonly tokens: TokensService) {}

  async handleConnection(client: Socket): Promise<void> {
    // Same-site (local development): the session cookie arrives with the handshake.
    // Cross-site (the API on its own domain): the page sends a socket token instead.
    const cookie = parseCookies(client.handshake.headers.cookie)[ACCESS_COOKIE];
    const { token } = client.handshake.auth as { token?: unknown };
    const userId =
      (cookie ? await this.tokens.verify(cookie, 'access') : null) ??
      (typeof token === 'string' ? await this.tokens.verify(token, 'socket') : null);
    if (!userId) {
      client.disconnect(true);
      return;
    }
    await client.join(room(userId));
  }

  emitToUser(userId: string, event: RealtimeEvent, payload: unknown): void {
    this.server?.to(room(userId)).emit(event, payload);
  }
}

const room = (userId: string) => `user:${userId}`;
