import { Injectable, Logger } from '@nestjs/common';
import {
  APPROVE_BEFORE_START_MS,
  AUTO_COMPLETE_AFTER_MS,
  calcRespondBy,
  calcSettlement,
  guestCancelKind,
  HOUR_MS,
  maskContacts,
  MAX_ACTIVE_REQUESTS_PER_DATE,
  MINUTE_MS,
  seasonPctForDate,
  tashkentDate,
  TooLateToBookError,
  type BookingStatus,
  type CreateBookingInput,
  type QuoteInput,
  type ResponseWindow,
  type SettlementKind,
} from '@mezbon/shared';
import { Clock } from '../common/clock.js';
import { badRequest, conflict, forbidden, notFound } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { HostsService } from '../hosts/hosts.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import {
  actionsFor,
  BOOKING_INCLUDE,
  hostIdOf,
  sideOf,
  toBookingView,
  type BookingAction,
  type BookingRow,
  type BookingView,
  type Side,
} from './booking.view.js';
import { TimerScheduler } from './timers.js';

type NotBookableReason = 'TOO_LATE_TO_BOOK' | 'HOST_NOT_ACTIVE' | 'HOST_BUSY';

interface Loaded {
  booking: BookingRow;
  side: Side;
  now: Date;
}

/**
 * The life of a booking, from request to payout.
 *
 * Every status change goes through `transition`, a compare-and-set on the
 * current status, so two requests racing for the same booking (a host
 * accepting while the timer expires it, a double click) cannot both win.
 * Money moves only after the status change has been won.
 */
@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly hosts: HostsService,
    private readonly payments: PaymentsService,
    private readonly notifications: NotificationsService,
    private readonly timers: TimerScheduler,
  ) {}

  // ---------------------------------------------------------------- reading

  /** Price and response deadline for a tour, before anything is booked. */
  async quote(input: QuoteInput) {
    const host = await this.hosts.requireApproved(input.hostId);
    const now = this.clock.now();
    const { window, reason } = await this.bookability(host, input.startAt, input.durationHours, now);
    return {
      price: this.hosts.priceFor(input, input.startAt),
      respondBy: window?.respondBy ?? null,
      bookable: reason === null,
      reason,
    };
  }

  async list(userId: string, side: Side): Promise<BookingView[]> {
    const now = this.clock.now();
    const rows = await this.prisma.booking.findMany({
      where: side === 'guest' ? { guestId: userId } : { hostId: userId },
      include: BOOKING_INCLUDE,
      orderBy: { startAt: 'desc' },
      take: 100,
    });
    return rows.map((row) => toBookingView(row, side, now));
  }

  async get(userId: string, bookingId: string): Promise<BookingView> {
    const { booking, side, now } = await this.load(userId, bookingId);
    return toBookingView(booking, side, now);
  }

  /** Other hosts for a guest whose request was declined or ran out of time. */
  async similarHosts(userId: string, bookingId: string) {
    const { booking, side } = await this.load(userId, bookingId);
    if (side !== 'guest') throw forbidden();
    return this.hosts.similar(booking);
  }

  // --------------------------------------------------------------- requests

  async create(guestId: string, input: CreateBookingInput): Promise<BookingView> {
    if (input.hostId === guestId) throw badRequest('CANNOT_BOOK_YOURSELF');
    const host = await this.hosts.requireApproved(input.hostId);
    const now = this.clock.now();

    const { window, reason } = await this.bookability(host, input.startAt, input.durationHours, now);
    if (!window || reason) throw conflict(reason ?? 'TOO_LATE_TO_BOOK');

    const tourDate = tashkentDate(input.startAt);
    const pending = await this.prisma.booking.findMany({
      where: { guestId, tourDate, status: 'PENDING' },
      select: { hostId: true },
    });
    if (pending.some((b) => b.hostId === input.hostId)) throw conflict('ALREADY_REQUESTED');
    if (pending.length >= MAX_ACTIVE_REQUESTS_PER_DATE) throw conflict('TOO_MANY_REQUESTS');

    const price = this.hosts.priceFor(input, input.startAt);
    const created = await this.prisma.booking.create({
      data: {
        guestId,
        hostId: input.hostId,
        startAt: input.startAt,
        endAt: new Date(input.startAt.getTime() + input.durationHours * HOUR_MS),
        tourDate,
        durationHours: input.durationHours,
        adults: input.adults,
        children: input.children,
        infants: input.infants,
        meetingPoint: input.meetingPoint,
        note: input.note ? maskContacts(input.note) : null,
        city: host.hostProfile.city,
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

    try {
      await this.payments.hold(created, input.paymentToken);
    } catch (err) {
      // No money was reserved, so the request never existed.
      await this.prisma.booking.delete({ where: { id: created.id } });
      throw err;
    }

    await this.timers.schedule('expire', created.id, window.respondBy);
    await this.notifications.notify(input.hostId, 'BOOKING_REQUEST', { bookingId: created.id });
    return this.get(guestId, created.id);
  }

  async accept(hostId: string, bookingId: string): Promise<BookingView> {
    const { booking, now } = await this.loadFor(hostId, bookingId, 'accept');
    if (await this.hosts.isBusy(hostId, booking.startAt, booking.endAt)) throw conflict('HOST_BUSY');

    await this.transition(bookingId, 'PENDING', { status: 'CONFIRMED', respondedAt: now, confirmedAt: now });
    try {
      await this.payments.capture(bookingId);
    } catch (err) {
      await this.prisma.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'PENDING', respondedAt: null, confirmedAt: null },
      });
      throw err;
    }
    await this.hosts.recordResponse(hostId, (now.getTime() - booking.createdAt.getTime()) / MINUTE_MS);
    await this.afterConfirmed({ ...booking, hostId }, now);
    await this.notifications.notify(booking.guestId, 'BOOKING_CONFIRMED', { bookingId });
    return this.changed(hostId, booking);
  }

  /**
   * Once a tour is confirmed, the guest has found a host for that day and the
   * host is taken for that time: their other requests and offers are closed.
   */
  async afterConfirmed(
    booking: { id: string; guestId: string; hostId: string; tourDate: string; startAt: Date; endAt: Date },
    now: Date,
  ): Promise<void> {
    const { id: bookingId, hostId } = booking;
    const superseded = await this.prisma.booking.findMany({
      where: {
        status: 'PENDING',
        id: { not: bookingId },
        OR: [
          { guestId: booking.guestId, tourDate: booking.tourDate },
          { hostId, startAt: { lt: booking.endAt }, endAt: { gt: booking.startAt } },
        ],
      },
      include: BOOKING_INCLUDE,
    });
    for (const other of superseded) {
      await this.closeUnconfirmed(
        other,
        other.guestId === booking.guestId
          ? { status: 'CANCELLED_BY_GUEST', reason: 'OTHER_HOST_CONFIRMED', now }
          : { status: 'DECLINED', reason: 'HOST_BUSY', now },
      ).catch((err: unknown) => this.logError(`closing superseded request ${other.id}`, err));
    }
    // Offers the host made for open requests at the same time are taken back.
    await this.prisma.application.updateMany({
      where: {
        hostId,
        status: 'PENDING',
        bookingId: { not: bookingId },
        booking: { startAt: { lt: booking.endAt }, endAt: { gt: booking.startAt } },
      },
      data: { status: 'WITHDRAWN' },
    });

    await this.timers.schedule('auto-complete', bookingId, new Date(booking.endAt.getTime() + AUTO_COMPLETE_AFTER_MS));
  }

  async decline(hostId: string, bookingId: string): Promise<BookingView> {
    const { booking, now } = await this.loadFor(hostId, bookingId, 'decline');
    await this.closeUnconfirmed(booking, { status: 'DECLINED', reason: null, now });
    await this.hosts.recordResponse(hostId, (now.getTime() - booking.createdAt.getTime()) / MINUTE_MS);
    return this.changed(hostId, booking);
  }

  /**
   * Called by the timer: the host did not answer in time. An open request
   * expires when nobody applied before `respondBy`, or when the guest has not
   * approved anyone an hour before the tour.
   */
  async expireIfDue(bookingId: string): Promise<void> {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId }, include: BOOKING_INCLUDE });
    const now = this.clock.now();
    if (!booking || booking.status !== 'PENDING' || booking.respondBy > now) return;
    if (booking.hostId === null && booking._count.applications > 0) {
      const approveBy = new Date(booking.startAt.getTime() - APPROVE_BEFORE_START_MS);
      if (approveBy > now) {
        await this.timers.schedule('expire', bookingId, approveBy);
        return;
      }
    }
    await this.closeUnconfirmed(booking, { status: 'EXPIRED', reason: null, now });
  }

  // ---------------------------------------------------------- cancellations

  async cancel(userId: string, bookingId: string, reason: string | null): Promise<BookingView> {
    const { booking, side, now } = await this.loadFor(userId, bookingId, 'cancel');

    if (booking.status === 'PENDING') {
      await this.closeUnconfirmed(booking, { status: 'CANCELLED_BY_GUEST', reason, now });
      return this.changed(userId, booking);
    }

    const data = { cancelledAt: now, cancelReason: reason };
    if (side === 'guest') {
      await this.transition(bookingId, 'CONFIRMED', { status: 'CANCELLED_BY_GUEST', ...data });
      // A late cancellation leaves the host a share, paid out right away.
      await this.settle(booking, guestCancelKind(now, booking.startAt), now);
      await this.notifications.notify(hostIdOf(booking), 'BOOKING_CANCELLED', { bookingId });
    } else {
      await this.transition(bookingId, 'CONFIRMED', { status: 'CANCELLED_BY_HOST', ...data });
      await this.settle(booking, 'HOST_CANCEL', null);
      await this.hosts.penalize(hostIdOf(booking));
      await this.notifications.notify(booking.guestId, 'BOOKING_CANCELLED', { bookingId });
    }
    return this.changed(userId, booking);
  }

  /** The host waited at the meeting point and the guest never came. */
  async reportNoShow(hostId: string, bookingId: string): Promise<BookingView> {
    const { booking, now } = await this.loadFor(hostId, bookingId, 'no-show');
    await this.transition(bookingId, 'CONFIRMED', { status: 'NO_SHOW_GUEST', cancelledAt: now });
    // Paid a day later, so the guest has time to object.
    await this.settle(booking, 'GUEST_NO_SHOW', new Date(now.getTime() + AUTO_COMPLETE_AFTER_MS));
    await this.notifications.notify(booking.guestId, 'GUEST_NO_SHOW', { bookingId });
    return this.changed(hostId, booking);
  }

  // ------------------------------------------------------------- completion

  /** The guest confirms the tour took place; the host is paid straight away. */
  async complete(guestId: string, bookingId: string): Promise<BookingView> {
    const { booking, now } = await this.loadFor(guestId, bookingId, 'complete');
    await this.finish(booking, now);
    return this.changed(guestId, booking);
  }

  /** Called by the timer: nobody objected for 24 hours after the tour ended. */
  async autoCompleteIfDue(bookingId: string): Promise<void> {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId }, include: BOOKING_INCLUDE });
    const now = this.clock.now();
    if (!booking || booking.status !== 'CONFIRMED') return;
    if (booking.endAt.getTime() + AUTO_COMPLETE_AFTER_MS > now.getTime()) return;
    await this.finish(booking, now);
    this.notifications.bookingChanged(bookingId, [booking.guestId, hostIdOf(booking)]);
  }

  private async finish(booking: BookingRow, now: Date): Promise<void> {
    await this.transition(booking.id, 'CONFIRMED', { status: 'COMPLETED', completedAt: now });
    await this.settle(booking, 'COMPLETED', now);
    await this.notifications.notify(hostIdOf(booking), 'BOOKING_COMPLETED', { bookingId: booking.id });
  }

  // -------------------------------------------------------------- disputes

  /** Freezes the booking's money until an admin has looked at it. */
  async complain(userId: string, bookingId: string, text: string): Promise<BookingView> {
    const { booking, side, now } = await this.loadFor(userId, bookingId, 'complaint');

    if (booking.status === 'NO_SHOW_GUEST' && !(await this.payments.cancelPayout(bookingId))) {
      throw conflict('ALREADY_PAID_OUT');
    }
    await this.transition(bookingId, booking.status, { status: 'DISPUTED' });
    await this.prisma.complaint.create({ data: { bookingId, authorId: userId, text, createdAt: now } });

    const other = side === 'guest' ? hostIdOf(booking) : booking.guestId;
    await this.notifications.notify(other, 'COMPLAINT_OPENED', { bookingId });
    return this.changed(userId, booking);
  }

  /** An admin's decision: the guest gets everything back, or the host is paid what the tour earned. */
  async resolveComplaint(complaintId: string, inFavourOf: 'GUEST' | 'HOST', resolution: string): Promise<void> {
    const complaint = await this.prisma.complaint.findUnique({
      where: { id: complaintId },
      include: { booking: { include: BOOKING_INCLUDE } },
    });
    if (!complaint) throw notFound('COMPLAINT_NOT_FOUND');
    if (complaint.status !== 'OPEN') throw conflict('ALREADY_RESOLVED');

    const { booking } = complaint;
    const now = this.clock.now();
    if (inFavourOf === 'GUEST') {
      await this.transition(booking.id, 'DISPUTED', { status: 'REFUNDED', cancelledAt: now });
      await this.settle(booking, 'HOST_NO_SHOW', null);
      await this.hosts.penalize(hostIdOf(booking));
    } else if (booking.settlementKind === 'GUEST_NO_SHOW') {
      // The guest objected to a no-show report and lost: the report stands.
      await this.transition(booking.id, 'DISPUTED', { status: 'NO_SHOW_GUEST' });
      await this.settle(booking, 'GUEST_NO_SHOW', now);
    } else {
      await this.transition(booking.id, 'DISPUTED', { status: 'COMPLETED', completedAt: now });
      await this.settle(booking, 'COMPLETED', now);
    }

    const authorWon = (complaint.authorId === booking.guestId) === (inFavourOf === 'GUEST');
    await this.prisma.complaint.update({
      where: { id: complaintId },
      data: { status: authorWon ? 'RESOLVED' : 'REJECTED', resolution, resolvedAt: now },
    });
    for (const userId of [booking.guestId, hostIdOf(booking)]) {
      await this.notifications.notify(userId, 'COMPLAINT_RESOLVED', { bookingId: booking.id });
    }
    this.notifications.bookingChanged(booking.id, [booking.guestId, hostIdOf(booking)]);
  }

  // ------------------------------------------------------------------ sweep

  /**
   * Does everything that is due: expires unanswered requests, completes tours
   * nobody objected to, sends scheduled payouts. Timers call the same code
   * for one booking at a time; this pass is the safety net.
   */
  async sweep(): Promise<void> {
    const now = this.clock.now();
    const [unanswered, finished, payouts] = await Promise.all([
      this.prisma.booking.findMany({
        where: {
          status: 'PENDING',
          OR: [
            { hostId: { not: null }, respondBy: { lte: now } },
            // Open requests: nobody applied in time, or nobody was approved an hour before the tour.
            { hostId: null, respondBy: { lte: now }, applications: { none: { status: 'PENDING' } } },
            { hostId: null, startAt: { lte: new Date(now.getTime() + APPROVE_BEFORE_START_MS) } },
          ],
        },
        select: { id: true },
      }),
      this.prisma.booking.findMany({
        where: { status: 'CONFIRMED', endAt: { lte: new Date(now.getTime() - AUTO_COMPLETE_AFTER_MS) } },
        select: { id: true },
      }),
      this.prisma.payout.findMany({
        where: { status: 'SCHEDULED', scheduledAt: { lte: now } },
        select: { bookingId: true },
      }),
    ]);

    const run = (what: string, work: Promise<unknown>) => work.catch((err: unknown) => this.logError(what, err));
    for (const { id } of unanswered) await run(`expiring ${id}`, this.expireIfDue(id));
    for (const { id } of finished) await run(`completing ${id}`, this.autoCompleteIfDue(id));
    for (const { bookingId } of payouts) await run(`paying out ${bookingId}`, this.payments.sendPayoutIfDue(bookingId));
  }

  // ---------------------------------------------------------------- helpers

  /** Loads a booking for one of its participants. Used by chat and reviews too. */
  async load(userId: string, bookingId: string): Promise<Loaded> {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId }, include: BOOKING_INCLUDE });
    const side = booking ? sideOf(booking, userId) : null;
    // A stranger gets the same answer as for a booking that does not exist.
    if (!booking || !side) throw notFound('BOOKING_NOT_FOUND');
    return { booking, side, now: this.clock.now() };
  }

  /** Loads a booking and checks that the user may perform `action` on it right now. */
  async loadFor(userId: string, bookingId: string, action: BookingAction): Promise<Loaded> {
    const loaded = await this.load(userId, bookingId);
    if (!actionsFor(loaded.booking, loaded.side, loaded.now).includes(action)) {
      throw conflict('ACTION_NOT_ALLOWED', { status: loaded.booking.status });
    }
    return loaded;
  }

  private async bookability(
    host: { id: string; hostProfile: { activeNowUntil: Date | null } },
    startAt: Date,
    durationHours: number,
    now: Date,
  ): Promise<{ window: ResponseWindow | null; reason: NotBookableReason | null }> {
    let window: ResponseWindow;
    try {
      window = calcRespondBy(now, startAt);
    } catch (err) {
      if (err instanceof TooLateToBookError) return { window: null, reason: 'TOO_LATE_TO_BOOK' };
      throw err;
    }
    if (window.activeNowOnly && !this.hosts.isActiveNow(host.hostProfile, now)) {
      return { window, reason: 'HOST_NOT_ACTIVE' };
    }
    const endAt = new Date(startAt.getTime() + durationHours * HOUR_MS);
    if (await this.hosts.isBusy(host.id, startAt, endAt)) return { window, reason: 'HOST_BUSY' };
    return { window, reason: null };
  }

  /** Moves the booking from `from` to a new state, or fails if someone else changed it first. */
  async transition(
    bookingId: string,
    from: BookingStatus,
    data: Prisma.BookingUncheckedUpdateManyInput & { status: BookingStatus },
  ): Promise<void> {
    const { count } = await this.prisma.booking.updateMany({ where: { id: bookingId, status: from }, data });
    if (count === 0) throw conflict('BOOKING_CHANGED');
  }

  /**
   * Ends a request no host confirmed: the hold is released and the other side is told.
   * For an open request, the hosts still waiting on it are told it has closed.
   */
  async closeUnconfirmed(
    booking: BookingRow,
    to: { status: 'DECLINED' | 'EXPIRED' | 'CANCELLED_BY_GUEST'; reason: string | null; now: Date },
  ): Promise<void> {
    const byHost = to.status === 'DECLINED';
    await this.transition(booking.id, 'PENDING', {
      status: to.status,
      cancelReason: to.reason,
      ...(byHost ? { respondedAt: to.now } : { cancelledAt: to.now }),
    });
    await this.settle(booking, 'NOT_CONFIRMED', null);

    const type =
      to.status === 'DECLINED' ? 'BOOKING_DECLINED' : to.status === 'EXPIRED' ? 'BOOKING_EXPIRED' : 'BOOKING_CANCELLED';
    if (booking.hostId === null) {
      const waiting = await this.prisma.application.findMany({
        where: { bookingId: booking.id, status: 'PENDING' },
        select: { hostId: true },
      });
      await this.prisma.application.updateMany({
        where: { bookingId: booking.id, status: 'PENDING' },
        data: { status: 'DECLINED' },
      });
      for (const { hostId } of waiting) {
        await this.notifications.notify(hostId, 'APPLICATION_DECLINED', { bookingId: booking.id });
      }
      if (to.status === 'EXPIRED') await this.notifications.notify(booking.guestId, type, { bookingId: booking.id });
      this.notifications.bookingChanged(booking.id, [booking.guestId, ...waiting.map((a) => a.hostId)]);
      return;
    }

    const tell = to.status === 'CANCELLED_BY_GUEST' ? booking.hostId : booking.guestId;
    await this.notifications.notify(tell, type, { bookingId: booking.id });
    this.notifications.bookingChanged(booking.id, [booking.guestId, booking.hostId]);
  }

  /**
   * Divides the booking's money according to `kind`: records the split,
   * refunds the guest's part and schedules the host's part for `payoutAt`.
   */
  private async settle(booking: BookingRow, kind: SettlementKind, payoutAt: Date | null): Promise<void> {
    const split = calcSettlement(kind, booking.totalCents);
    await this.prisma.booking.update({
      where: { id: booking.id },
      data: {
        settlementKind: kind,
        refundCents: split.refundCents,
        hostEarnedCents: split.hostCents,
        platformEarnedCents: split.platformCents,
      },
    });
    await this.payments.refund(booking.id, split.refundCents);

    if (split.hostCents <= 0 || !payoutAt) return;
    await this.payments.schedulePayout(booking.id, hostIdOf(booking), split.hostCents, payoutAt);
    if (payoutAt <= this.clock.now()) await this.payments.sendPayoutIfDue(booking.id);
    else await this.timers.schedule('payout', booking.id, payoutAt);
  }

  /** Pushes the change to both participants and returns the fresh view for the caller. */
  changed(userId: string, booking: { id: string; guestId: string; hostId: string | null }): Promise<BookingView> {
    this.notifications.bookingChanged(booking.id, booking.hostId ? [booking.guestId, booking.hostId] : [booking.guestId]);
    return this.get(userId, booking.id);
  }

  logError(what: string, err: unknown): void {
    this.logger.error(`${what} failed`, err instanceof Error ? err.stack : String(err));
  }
}
