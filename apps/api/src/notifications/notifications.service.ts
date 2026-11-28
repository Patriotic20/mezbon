import { Injectable } from '@nestjs/common';
import type { NotificationType } from '@mezbon/shared';
import { Clock } from '../common/clock.js';
import { PrismaService } from '../common/prisma.service.js';
import { RealtimeGateway } from './realtime.gateway.js';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly realtime: RealtimeGateway,
  ) {}

  /** Stores an in-site notification and pushes it to the user's open tabs. */
  async notify(userId: string, type: NotificationType, payload: Record<string, string | number | null>): Promise<void> {
    const notification = await this.prisma.notification.create({
      data: { userId, type, payload, createdAt: this.clock.now() },
      omit: { userId: true },
    });
    this.realtime.emitToUser(userId, 'notification', notification);
  }

  /** Tells both sides of a booking to reload it. */
  bookingChanged(bookingId: string, userIds: string[]): void {
    for (const userId of userIds) this.realtime.emitToUser(userId, 'booking', { bookingId });
  }

  async list(userId: string) {
    const [items, unread] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        omit: { userId: true },
      }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { items, unread };
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: this.clock.now() },
    });
  }
}
