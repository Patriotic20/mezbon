import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { LogSmsProvider, SmsProvider } from './sms.provider.js';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [AuthService, { provide: SmsProvider, useClass: LogSmsProvider }],
  exports: [SmsProvider],
})
export class AuthModule {}
