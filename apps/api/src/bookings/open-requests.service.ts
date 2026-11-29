import { Injectable } from '@nestjs/common';
import {
  calcRespondBy,
  maskContacts,
  MAX_ACTIVE_REQUESTS_PER_DATE,
  HOUR_MS,
  rankApplicants,
  requiresActiveNow,
  seasonPctForDate,
  tashkentDate,
  TooLateToBookError,
  type CreateOpenRequestInput,
  type ResponseWindow,
} from '@mezbon/shared';
import { Clock } from '../common/clock.js';
import { conflict, forbidden, notFound } from '../common/errors.js';
import { PERSON_SELECT, toPublicPerson } from '../common/person.js';
import { PrismaService } from '../common/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { HOST_SELECT, HostsService, type ApprovedHost } from '../hosts/hosts.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import type { BookingView } from './booking.view.js';
import { BookingsService } from './bookings.service.js';
import { TimerScheduler } from './timers.js';

const LIVE_APPLICATION = { status: { in: ['PENDING', 'APPROVED'] } } satisfies Prisma.ApplicationWhereInput;

const APPLICATION_SELECT = {
  id: true,
  bookingId: true,
  status: true,
  message: true,
  createdAt: true,
  host: { select: HOST_SELECT },
} satisfies Prisma.ApplicationSelect;

/**
 * Open requests: the guest says where, when, in which language and what they
 * would like to do, without choosing a host. Every approved host of the city
 * is told; hosts who are free apply; the guest reads their profiles and
 * approves one. Only then is the card charged and the contacts opened.
 *
 * An open request is a Booking with no host. Once a host is approved it is an
 * ordinary confirmed booking, and everything after that (chat, cancellation,
 * completion, payout, review, complaints) is BookingsService's.
 */
@Injectable()
export class OpenRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly hosts: HostsService,
    private readonly payments: PaymentsService,
    private readonly notifications: NotificationsService,
    private readonly timers: TimerScheduler,
    private readonly bookings: BookingsService,
  ) {}

  // ------------------------------------------------------------------ guest

  async create(guestId: string, input: CreateOpenRequestInput): Promise<BookingView> {
    const now = this.clock.now();
    let window: ResponseWindow;
    try {
      window = calcRespondBy(now, input.startAt);
    } catch (err) {
      if (err instanceof TooLateToBookError) throw conflict('TOO_LATE_TO_BOOK');
      throw err;
    }

    const tourDate = tashkentDate(input.startAt);
    const pending = await this.prisma.booking.count({ where: { guestId, tourDate, status: 'PENDING' } });
    if (pending >= MAX_ACTIVE_REQUESTS_PER_DATE) throw conflict('TOO_MANY_REQUESTS');

    // Who hears about it: every approved host of the city; at short notice only those active now.
    const recipients = await this.prisma.hostProfile.findMany({
      where: {
        city: input.city,
        verificationStatus: 'APPROVED',
        userId: { not: guestId },
        ...(window.activeNowOnly ? { activeNowUntil: { gt: now } } : {}),
      },
      select: { userId: true },
    });
    if (recipients.length === 0) throw conflict(window.activeNowOnly ? 'NO_ACTIVE_HOSTS_IN_CITY' : 'NO_HOSTS_IN_CITY');

    const price = this.hosts.priceFor(input, input.startAt);
    const created = await this.prisma.booking.create({
      data: {
        guestId,
        hostId: null,
        city: input.city,
        language: input.language,
        wishes: maskContacts(input.wishes),
        hostGender: input.hostGender ?? null,
        startAt: input.startAt,
        endAt: new Date(input.startAt.getTime() + input.durationHours * HOUR_MS),
        tourDate,
        durationHours: input.durationHours,
        adults: input.adults,
        children: input.children,
        infants: input.infants,
        meetingPoint: input.meetingPoint,
        baseCents: price.baseCents,
        seasonPct: seasonPctForDate(input.startAt),
        totalCents: price.totalCents,
        platformFeeCents: price.platformFeeCents,
        hostShareCents: price.hostShareCents,
        uzsPerUsd: price.uzsPerUsd,
        totalUzs: price.totalUzs,
        respondBy: window.respondBy,
        createdAt: now,
      },
    });

    await this.timers.schedule('expire', created.id, window.respondBy);
    for (const { userId } of recipients) {
      await this.notifications.notify(userId, 'REQUEST_NEW', { bookingId: created.id });
    }
    return this.bookings.get(guestId, created.id);
  }

  /** The hosts who applied, best match first. Only the guest who posted the request sees them. */
  async applications(guestId: string, bookingId: string) {
    const { booking, side, now } = await this.bookings.load(guestId, bookingId);
    if (side !== 'guest') throw forbidden();
    const rows = await this.prisma.application.findMany({
      where: { bookingId, status: { not: 'WITHDRAWN' } },
      select: APPLICATION_SELECT,
      orderBy: { createdAt: 'asc' },
    });
    const views = rows.map((a) => ({
      id: a.id,
      bookingId: a.bookingId,
      status: a.status,
      message: a.message,
      createdAt: a.createdAt,
      host: this.hosts.toPublic(a.host as ApprovedHost, now),
    }));
    return rankApplicants(views, { language: booking.language, hostGender: booking.hostGender });
  }

  /** The guest chooses a host: the tour is confirmed, the price charged, the contacts opened. */
  async approve(guestId: string, bookingId: string, applicationId: string, paymentToken: string): Promise<BookingView> {
    const { booking, now } = await this.bookings.loadFor(guestId, bookingId, 'approve');
    const application = await this.prisma.application.findFirst({
      where: { id: applicationId, bookingId, status: 'PENDING' },
      select: { hostId: true },
    });
    if (!application) throw conflict('APPLICATION_NOT_AVAILABLE');
    const { hostId } = application;
    await this.hosts.requireApproved(hostId);
    if (await this.hosts.isBusy(hostId, booking.startAt, booking.endAt)) throw conflict('HOST_BUSY');

    const { count } = await this.prisma.booking.updateMany({
      where: { id: bookingId, status: 'PENDING', hostId: null },
      data: { status: 'CONFIRMED', hostId, respondedAt: now, confirmedAt: now },
    });
    if (count === 0) throw conflict('BOOKING_CHANGED');

    try {
      await this.payments.hold(booking, paymentToken);
      await this.payments.capture(bookingId);
    } catch (err) {
      // Nothing was taken: put the request back as it was.
      await this.payments.refund(bookingId, booking.totalCents).catch(() => undefined);
      await this.prisma.payment.deleteMany({ where: { bookingId } });
      await this.prisma.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED', hostId },
        data: { status: 'PENDING', hostId: null, respondedAt: null, confirmedAt: null },
      });
      throw err;
    }

    await this.prisma.application.update({ where: { id: applicationId }, data: { status: 'APPROVED' } });
    const others = await this.prisma.application.findMany({
      where: { bookingId, status: 'PENDING' },
      select: { hostId: true },
    });
    await this.prisma.application.updateMany({ where: { bookingId, status: 'PENDING' }, data: { status: 'DECLINED' } });
    for (const other of others) {
      await this.notifications.notify(other.hostId, 'APPLICATION_DECLINED', { bookingId });
    }

    const confirmed = { ...booking, hostId };
    await this.bookings.afterConfirmed(confirmed, now);
    await this.notifications.notify(hostId, 'APPLICATION_APPROVED', { bookingId });
    this.notifications.bookingChanged(bookingId, others.map((o) => o.hostId));
    return this.bookings.changed(guestId, confirmed);
  }

  // ------------------------------------------------------------------- host

  /**
   * Open requests in the host's city they can still apply to, and those they
   * have already applied to. Short-notice requests are shown only to hosts
   * who are active now.
   */
  async feed(hostId: string) {
    const host = await this.requireHost(hostId);
    const now = this.clock.now();
    const activeNow = this.hosts.isActiveNow(host.hostProfile, now);
    const rows = await this.prisma.booking.findMany({
      where: {
        status: 'PENDING',
        hostId: null,
        city: host.hostProfile.city,
        guestId: { not: hostId },
        OR: [{ respondBy: { gt: now } }, { applications: { some: { hostId, status: { not: 'WITHDRAWN' } } } }],
      },
      include: {
        guest: { select: PERSON_SELECT },
        applications: { where: { hostId }, select: { id: true, status: true, message: true, createdAt: true } },
        _count: { select: { applications: { where: LIVE_APPLICATION } } },
      },
      orderBy: { startAt: 'asc' },
      take: 100,
    });

    return rows
      .map((b) => {
        const mine = b.applications.find((a) => a.status !== 'WITHDRAWN') ?? null;
        return { b, mine };
      })
      .filter(({ b, mine }) => mine || activeNow || !requiresActiveNow(b.startAt.getTime() - b.createdAt.getTime()))
      .map(({ b, mine }) => ({
        id: b.id,
        city: b.city ?? host.hostProfile.city,
        language: b.language ?? '',
        wishes: b.wishes ?? '',
        hostGender: b.hostGender,
        startAt: b.startAt,
        endAt: b.endAt,
        durationHours: b.durationHours,
        adults: b.adults,
        children: b.children,
        infants: b.infants,
        meetingPoint: b.meetingPoint,
        hostShareCents: b.hostShareCents,
        totalCents: b.totalCents,
        uzsPerUsd: b.uzsPerUsd,
        respondBy: b.respondBy,
        createdAt: b.createdAt,
        applicationsCount: b._count.applications,
        guest: toPublicPerson(b.guest, now),
        speaksLanguage: host.languages.some((l) => l.code === b.language),
        myApplication: mine,
      }));
  }

  async apply(hostId: string, bookingId: string, message: string | null): Promise<void> {
    const host = await this.requireHost(hostId);
    const now = this.clock.now();
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      select: { id: true, guestId: true, hostId: true, status: true, city: true, startAt: true, endAt: true, respondBy: true, createdAt: true },
    });
    if (!booking || booking.guestId === hostId) throw notFound('BOOKING_NOT_FOUND');
    if (booking.status !== 'PENDING' || booking.hostId !== null) throw conflict('NOT_OPEN');
    if (booking.city !== host.hostProfile.city) throw forbidden('OTHER_CITY');
    if (booking.respondBy <= now) throw conflict('APPLICATIONS_CLOSED');
    if (
      requiresActiveNow(booking.startAt.getTime() - booking.createdAt.getTime()) &&
      !this.hosts.isActiveNow(host.hostProfile, now)
    ) {
      throw conflict('HOST_NOT_ACTIVE');
    }
    if (await this.hosts.isBusy(hostId, booking.startAt, booking.endAt)) throw conflict('HOST_BUSY');

    const text = message ? maskContacts(message) : null;
    const existing = await this.prisma.application.findUnique({
      where: { bookingId_hostId: { bookingId, hostId } },
      select: { status: true },
    });
    if (existing && existing.status !== 'WITHDRAWN') throw conflict('ALREADY_APPLIED');
    if (existing) {
      await this.prisma.application.update({
        where: { bookingId_hostId: { bookingId, hostId } },
        data: { status: 'PENDING', message: text, createdAt: now },
      });
    } else {
      await this.prisma.application.create({ data: { bookingId, hostId, message: text, createdAt: now } });
    }

    await this.notifications.notify(booking.guestId, 'APPLICATION_NEW', { bookingId });
    this.notifications.bookingChanged(bookingId, [booking.guestId]);
  }

  async withdraw(hostId: string, bookingId: string): Promise<void> {
    const { count } = await this.prisma.application.updateMany({
      where: { bookingId, hostId, status: 'PENDING' },
      data: { status: 'WITHDRAWN' },
    });
    if (count === 0) throw notFound('APPLICATION_NOT_FOUND');
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId }, select: { guestId: true } });
    if (booking) this.notifications.bookingChanged(bookingId, [booking.guestId]);
  }

  private async requireHost(hostId: string): Promise<ApprovedHost> {
    try {
      return await this.hosts.requireApproved(hostId);
    } catch {
      throw forbidden('HOST_NOT_APPROVED');
    }
  }
}
