import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  PORT: z.coerce.number().int().default(4000),
  WEB_ORIGIN: z.string().default('http://localhost:3000'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  UZS_PER_USD: z.coerce.number().int().positive().default(12_000),
  UPLOAD_DIR: z.string().default('./uploads'),
  /** `off` disables the Redis-backed timers; tests drive the due work themselves. */
  TIMERS: z.enum(['bullmq', 'off']).default('bullmq'),
});

export class AppConfig {
  nodeEnv!: 'development' | 'test' | 'production';
  databaseUrl!: string;
  redisUrl!: string;
  port!: number;
  webOrigin!: string;
  jwtSecret!: string;
  uzsPerUsd!: number;
  uploadDir!: string;
  timers!: 'bullmq' | 'off';

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment: ${problems}`);
  }
  const e = parsed.data;
  return Object.assign(new AppConfig(), {
    nodeEnv: e.NODE_ENV,
    databaseUrl: e.DATABASE_URL,
    redisUrl: e.REDIS_URL,
    port: e.PORT,
    webOrigin: e.WEB_ORIGIN,
    jwtSecret: e.JWT_SECRET,
    uzsPerUsd: e.UZS_PER_USD,
    uploadDir: e.UPLOAD_DIR,
    timers: e.TIMERS,
  });
}
