import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, OnModuleInit } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';
import { MINUTE_MS } from '@mezbon/shared';
import { Clock } from '../common/clock.js';
import { PaymentsService } from '../payments/payments.service.js';
import { BookingsService } from './bookings.service.js';
import { TimerScheduler, type TimerKind } from './timers.js';

export const TIMERS_QUEUE = 'booking-timers';
const SWEEP = 'sweep';
const SWEEP_EVERY_MS = 5 * MINUTE_MS;

@Injectable()
export class BullTimerScheduler extends TimerScheduler implements OnModuleInit {
  constructor(
    @InjectQueue(TIMERS_QUEUE) private readonly queue: Queue,
    private readonly clock: Clock,
  ) {
    super();
  }

  async onModuleInit(): Promise<void> {
    await this.queue.upsertJobScheduler(SWEEP, { every: SWEEP_EVERY_MS }, { name: SWEEP });
  }

  async schedule(kind: TimerKind, bookingId: string, at: Date): Promise<void> {
    await this.queue.add(
      kind,
      { bookingId },
      {
        // A second after the deadline, so the handler never runs a moment too early.
        delay: Math.max(0, at.getTime() - this.clock.now().getTime()) + 1000,
        // One pending timer of each kind per booking. BullMQ ids may not contain ':'.
        jobId: `${kind}_${bookingId}`,
        attempts: 5,
        backoff: { type: 'exponential', delay: 30_000 },
        removeOnComplete: true,
        removeOnFail: 500,
      },
    );
  }
}

@Processor(TIMERS_QUEUE)
export class TimersProcessor extends WorkerHost {
  constructor(
    private readonly bookings: BookingsService,
    private readonly payments: PaymentsService,
  ) {
    super();
  }

  async process(job: Job<{ bookingId?: string }>): Promise<void> {
    const { bookingId } = job.data;
    if (job.name === SWEEP) return this.bookings.sweep();
    if (!bookingId) return;
    switch (job.name as TimerKind) {
      case 'expire':
        await this.bookings.expireIfDue(bookingId);
        return;
      case 'auto-complete':
        await this.bookings.autoCompleteIfDue(bookingId);
        return;
      case 'payout':
        await this.payments.sendPayoutIfDue(bookingId);
        return;
    }
  }
}
