import { Injectable } from '@nestjs/common';
import { maskContacts } from '@mezbon/shared';
import { PrismaService } from '../common/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RealtimeGateway } from '../notifications/realtime.gateway.js';
import { hostIdOf } from './booking.view.js';
import { BookingsService } from './bookings.service.js';

const MESSAGE_SELECT = { id: true, bookingId: true, senderId: true, text: true, createdAt: true, readAt: true } as const;

/** The conversation attached to a booking. */
@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  /** The conversation so far. Reading it marks the other side's messages as read. */
  async list(userId: string, bookingId: string) {
    const { now } = await this.bookings.load(userId, bookingId);
    await this.prisma.message.updateMany({
      where: { bookingId, senderId: { not: userId }, readAt: null },
      data: { readAt: now },
    });
    return this.prisma.message.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'asc' },
      take: 500,
      select: MESSAGE_SELECT,
    });
  }

  async send(userId: string, bookingId: string, text: string) {
    const { booking, side, now } = await this.bookings.loadFor(userId, bookingId, 'chat');

    const message = await this.prisma.message.create({
      data: {
        bookingId,
        senderId: userId,
        // Until the host confirms, contacts are removed before the text is stored,
        // so they cannot leak later through history or exports.
        text: booking.confirmedAt === null ? maskContacts(text) : text,
        createdAt: now,
      },
      select: MESSAGE_SELECT,
    });

    const recipient = side === 'guest' ? hostIdOf(booking) : booking.guestId;
    this.realtime.emitToUser(recipient, 'message', message);
    this.realtime.emitToUser(userId, 'message', message);

    // One unread "new message" notification per booking is enough.
    const alreadyTold = await this.prisma.notification.count({
      where: { userId: recipient, type: 'NEW_MESSAGE', readAt: null, payload: { path: ['bookingId'], equals: bookingId } },
    });
    if (alreadyTold === 0) await this.notifications.notify(recipient, 'NEW_MESSAGE', { bookingId });
    return message;
  }
}
