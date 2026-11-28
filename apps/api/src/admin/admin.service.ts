import { Injectable } from '@nestjs/common';
import type { BookingStatus, ComplaintStatus, PayoutStatus, VerificationStatus } from '@mezbon/shared';
import { conflict, notFound } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

const PARTY = { select: { id: true, firstName: true, lastName: true, email: true, phone: true } } as const;

/** Moderation views. Unlike the public API, these show full names and contacts. */
@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  listHosts(status: VerificationStatus) {
    return this.prisma.user.findMany({
      where: { hostProfile: { verificationStatus: status } },
      orderBy: { hostProfile: { updatedAt: 'asc' } },
      take: 100,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        patronymic: true,
        phone: true,
        photoUrl: true,
        birthYear: true,
        gender: true,
        languages: { select: { code: true, level: true } },
        hostProfile: { omit: { payoutCardToken: true } },
      },
    });
  }

  async decideHost(hostId: string, approve: boolean, reason: string | null): Promise<void> {
    const profile = await this.prisma.hostProfile.findUnique({ where: { userId: hostId } });
    if (!profile) throw notFound('HOST_NOT_FOUND');
    if (profile.verificationStatus !== 'PENDING') throw conflict('NOT_PENDING');

    await this.prisma.hostProfile.update({
      where: { userId: hostId },
      data: approve
        ? { verificationStatus: 'APPROVED', rejectionReason: null }
        : { verificationStatus: 'REJECTED', rejectionReason: reason },
    });
    await this.notifications.notify(hostId, approve ? 'HOST_APPROVED' : 'HOST_REJECTED', { reason });
  }

  listBookings(status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        guest: PARTY,
        host: PARTY,
        payment: { select: { status: true, provider: true, amountUzs: true, refundedCents: true } },
        payout: { select: { status: true, amountCents: true, scheduledAt: true, sentAt: true } },
      },
    });
  }

  listComplaints(status: ComplaintStatus) {
    return this.prisma.complaint.findMany({
      where: { status },
      orderBy: { createdAt: 'asc' },
      take: 100,
      include: {
        author: PARTY,
        booking: { include: { guest: PARTY, host: PARTY } },
      },
    });
  }

  listPayouts(status?: PayoutStatus) {
    return this.prisma.payout.findMany({
      where: status ? { status } : {},
      orderBy: { scheduledAt: 'desc' },
      take: 100,
      include: { host: PARTY, booking: { select: { id: true, status: true, startAt: true } } },
    });
  }
}
