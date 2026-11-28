import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppConfig } from './config.js';
import { StorageService, UPLOADS_PREFIX } from './users/storage.service.js';

/** HTTP-level setup shared by the real server and the e2e tests. */
export function setupApp(app: NestExpressApplication): void {
  const config = app.get(AppConfig);
  app.use(cookieParser());
  app.enableCors({ origin: config.webOrigin.split(','), credentials: true });
  app.useStaticAssets(app.get(StorageService).dir, { prefix: UPLOADS_PREFIX });
  app.enableShutdownHooks();
}
