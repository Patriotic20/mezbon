import { BullModule } from '@nestjs/bullmq';
import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { AdminModule } from './admin/admin.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BookingsModule, timersEnabled } from './bookings/bookings.module.js';
import { AuthGuard } from './common/auth.js';
import { CommonModule } from './common/common.module.js';
import { badRequest } from './common/errors.js';
import { AppConfig } from './config.js';
import { HealthController } from './health.controller.js';
import { HostsModule } from './hosts/hosts.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { UsersModule } from './users/users.module.js';

const validationPipe = new StandardSchemaValidationPipe({
  exceptionFactory: (issues) =>
    badRequest(
      'VALIDATION_FAILED',
      issues.map((issue) => ({
        path: (issue.path ?? []).map((seg) => (typeof seg === 'object' ? seg.key : seg)).join('.'),
        message: issue.message,
      })),
    ),
});

@Module({
  imports: [
    CommonModule,
    ...(timersEnabled
      ? [
          BullModule.forRootAsync({
            inject: [AppConfig],
            useFactory: (config: AppConfig) => ({ connection: { url: config.redisUrl } }),
          }),
        ]
      : []),
    AuthModule,
    UsersModule,
    HostsModule,
    BookingsModule,
    ReviewsModule,
    NotificationsModule,
    AdminModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_PIPE, useValue: validationPipe },
  ],
})
export class AppModule {}
