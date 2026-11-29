import { Injectable } from '@nestjs/common';
import type { ReviewInput } from '@mezbon/shared';
import { Clock } from '../common/clock.js';
import { PrismaService } from '../common/prisma.service.js';
import { hostIdOf } from '../bookings/booking.view.js';
import { BookingsService } from '../bookings/bookings.service.js';
import { HostsService } from '../hosts/hosts.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly bookings: BookingsService,
    private readonly hosts: HostsService,
    private readonly notifications: NotificationsService,
  ) {}

  /** A guest rates the host once, after the tour has taken place. */
  async create(guestId: string, bookingId: string, input: ReviewInput) {
    const { booking, now } = await this.bookings.loadFor(guestId, bookingId, 'review');
    const hostId = hostIdOf(booking);
    const review = await this.prisma.review.create({
      data: {
        bookingId,
        authorId: guestId,
        hostId,
        rating: input.rating,
        text: input.text ?? null,
        createdAt: now,
      },
      select: { rating: true, text: true, createdAt: true },
    });
    await this.hosts.recalcRating(hostId);
    await this.notifications.notify(hostId, 'NEW_REVIEW', { bookingId, rating: input.rating });
    return review;
  }

  async listForHost(hostId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { hostId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        rating: true,
        text: true,
        createdAt: true,
        author: { select: { firstName: true, photoUrl: true } },
      },
    });
    return reviews;
  }
}
