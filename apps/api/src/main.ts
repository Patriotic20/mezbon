import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { AppConfig } from './config.js';
import { setupApp } from './setup.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
setupApp(app);
const { port } = app.get(AppConfig);
await app.listen(port);
new Logger('Bootstrap').log(`API listening on http://localhost:${port}`);
