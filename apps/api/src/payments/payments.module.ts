import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { MockPaymentProvider, PaymentProvider } from './payment.provider.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [NotificationsModule],
  // The one line to change when a real payment system is chosen.
  providers: [PaymentsService, { provide: PaymentProvider, useClass: MockPaymentProvider }],
  exports: [PaymentsService, PaymentProvider],
})
export class PaymentsModule {}
