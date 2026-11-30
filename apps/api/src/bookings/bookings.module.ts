import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
// Loads .env before TIMERS is read below.
import '../config.js';
import { HostsModule } from '../hosts/hosts.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { BullTimerScheduler, TimersProcessor, TIMERS_QUEUE } from './bull-timers.js';
import { ChatService } from './chat.service.js';
import { OpenRequestsController } from './open-requests.controller.js';
import { OpenRequestsService } from './open-requests.service.js';
import { NoopTimerScheduler, TimerScheduler } from './timers.js';

export const timersEnabled = process.env['TIMERS'] !== 'off';

@Module({
  imports: [
    HostsModule,
    PaymentsModule,
    NotificationsModule,
    ...(timersEnabled ? [BullModule.registerQueue({ name: TIMERS_QUEUE })] : []),
  ],
  controllers: [BookingsController, OpenRequestsController],
  providers: [
    BookingsService,
    ChatService,
    OpenRequestsService,
    ...(timersEnabled
      ? [TimersProcessor, { provide: TimerScheduler, useClass: BullTimerScheduler }]
      : [{ provide: TimerScheduler, useClass: NoopTimerScheduler }]),
  ],
  exports: [BookingsService],
})
export class BookingsModule {}
