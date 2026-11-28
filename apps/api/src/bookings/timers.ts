import { Injectable } from '@nestjs/common';

export type TimerKind = 'expire' | 'auto-complete' | 'payout';

/**
 * Asks for a booking to be looked at again at a given moment.
 * A timer is only a nudge: the handler re-reads the booking and decides from
 * its current state, and a periodic sweep catches anything a lost timer missed.
 */
export abstract class TimerScheduler {
  abstract schedule(kind: TimerKind, bookingId: string, at: Date): Promise<void>;
}

/** Used when timers are off (tests): due work is driven by calling `BookingsService.sweep()`. */
@Injectable()
export class NoopTimerScheduler extends TimerScheduler {
  async schedule(): Promise<void> {}
}
