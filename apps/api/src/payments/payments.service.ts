import { Injectable, Logger } from '@nestjs/common';
import { usdCentsToUzs } from '@mezbon/shared';
import { Clock } from '../common/clock.js';
import { paymentRequired } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PaymentDeclinedError, PaymentProvider } from './payment.provider.js';

interface PricedBooking {
  id: string;
  totalCents: number;
  totalUzs: number;
  uzsPerUsd: number;
}

/** Moves the money of a booking: guest's card -> platform -> back to the guest or on to the host. */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly provider: PaymentProvider,
    private readonly notifications: NotificationsService,
  ) {}

  /** Reserves the full price on the guest's card when the request is sent. */
  async hold(booking: PricedBooking, cardToken: string): Promise<void> {
    let ref: string;
    try {
      ({ ref } = await this.provider.hold({ amountUzs: booking.totalUzs, cardToken, reference: booking.id }));
    } catch (err) {
      if (err instanceof PaymentDeclinedError) throw paymentRequired();
      throw err;
    }
    await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        provider: this.provider.name,
        providerRef: ref,
        status: 'HELD',
        amountCents: booking.totalCents,
        amountUzs: booking.totalUzs,
      },
    });
  }

  /** Takes the reserved money once the host has confirmed. */
  async capture(bookingId: string): Promise<void> {
    const payment = await this.prisma.payment.findUniqueOrThrow({ where: { bookingId } });
    if (payment.status !== 'HELD') return;
    await this.provider.capture(payment.providerRef);
    await this.prisma.payment.update({ where: { bookingId }, data: { status: 'CAPTURED' } });
  }

  /**
   * Makes sure the guest has got `refundCents` back in total. Calling it again
   * with a larger amount refunds only the difference. A hold that was never
   * captured is simply released, which always returns everything.
   */
  async refund(bookingId: string, refundCents: number): Promise<void> {
    const payment = await this.prisma.payment.findUnique({ where: { bookingId } });
    if (!payment) return;

    if (payment.status === 'HELD') {
      await this.provider.release(payment.providerRef);
      await this.prisma.payment.update({ where: { bookingId }, data: { status: 'RELEASED' } });
      return;
    }
    if (payment.status !== 'CAPTURED' && payment.status !== 'PARTIALLY_REFUNDED') return;

    const target = Math.min(refundCents, payment.amountCents);
    if (target <= payment.refundedCents) return;

    // Convert totals, not the difference, so partial refunds never drift from the charged amount by rounding.
    const toUzs = (cents: number) =>
      cents >= payment.amountCents ? payment.amountUzs : Math.round((cents * payment.amountUzs) / payment.amountCents);
    await this.provider.refund(payment.providerRef, toUzs(target) - toUzs(payment.refundedCents));
    await this.prisma.payment.update({
      where: { bookingId },
      data: { status: target >= payment.amountCents ? 'REFUNDED' : 'PARTIALLY_REFUNDED', refundedCents: target },
    });
  }

  /** Records that the host is owed money; `sendPayoutIfDue` transfers it at `scheduledAt`. */
  async schedulePayout(bookingId: string, hostId: string, amountCents: number, scheduledAt: Date): Promise<void> {
    if (amountCents <= 0) return;
    const data = { hostId, amountCents, scheduledAt, status: 'SCHEDULED' as const };
    await this.prisma.payout.upsert({ where: { bookingId }, create: { bookingId, ...data }, update: data });
  }

  /** Stops a payout that has not been sent yet. Returns false if the money is already gone. */
  async cancelPayout(bookingId: string): Promise<boolean> {
    const payout = await this.prisma.payout.findUnique({ where: { bookingId }, select: { status: true } });
    if (!payout || payout.status === 'CANCELLED') return true;
    const { count } = await this.prisma.payout.updateMany({
      where: { bookingId, status: 'SCHEDULED' },
      data: { status: 'CANCELLED' },
    });
    return count > 0;
  }

  /**
   * Transfers a scheduled payout to the host's card. Safe to call repeatedly
   * and concurrently: only one caller wins the SCHEDULED -> SENT transition.
   */
  async sendPayoutIfDue(bookingId: string): Promise<boolean> {
    const now = this.clock.now();
    const payout = await this.prisma.payout.findUnique({
      where: { bookingId },
      include: {
        booking: { select: { uzsPerUsd: true, status: true } },
        host: { select: { hostProfile: { select: { payoutCardToken: true } } } },
      },
    });
    if (!payout || payout.status !== 'SCHEDULED' || payout.scheduledAt > now) return false;

    const cardToken = payout.host.hostProfile?.payoutCardToken;
    if (!cardToken) {
      this.logger.warn(`payout for booking ${bookingId} is waiting: the host has no payout card`);
      return false;
    }

    const claimed = await this.prisma.payout.updateMany({
      where: { id: payout.id, status: 'SCHEDULED' },
      data: { status: 'SENT', sentAt: now },
    });
    if (claimed.count === 0) return false;

    try {
      const { ref } = await this.provider.payout({
        amountUzs: usdCentsToUzs(payout.amountCents, payout.booking.uzsPerUsd),
        cardToken,
        reference: bookingId,
      });
      await this.prisma.payout.update({ where: { id: payout.id }, data: { providerRef: ref } });
    } catch (err) {
      // Put it back so the next sweep retries.
      await this.prisma.payout.update({ where: { id: payout.id }, data: { status: 'SCHEDULED', sentAt: null } });
      this.logger.error(`payout for booking ${bookingId} failed`, err instanceof Error ? err.stack : String(err));
      return false;
    }

    await this.prisma.booking.updateMany({
      where: { id: bookingId, status: 'COMPLETED' },
      data: { status: 'PAID_OUT' },
    });
    await this.notifications.notify(payout.hostId, 'PAYOUT_SENT', { bookingId, amountCents: payout.amountCents });
    return true;
  }

  tokenizeCard(cardNumber: string): Promise<{ token: string; last4: string }> {
    return this.provider.tokenizeCard(cardNumber);
  }
}
