import { Global, Module } from '@nestjs/common';
import { AppConfig, loadConfig } from '../config.js';
import { Clock } from './clock.js';
import { PrismaService } from './prisma.service.js';
import { TokensService } from './tokens.service.js';

/** Infrastructure every feature module needs. */
@Global()
@Module({
  providers: [{ provide: AppConfig, useFactory: () => loadConfig() }, Clock, PrismaService, TokensService],
  exports: [AppConfig, Clock, PrismaService, TokensService],
})
export class CommonModule {}
