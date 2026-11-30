import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type TestAgent from 'supertest/lib/agent.js';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { LogSmsProvider, SmsProvider } from '../src/auth/sms.provider.js';
import { BookingsService } from '../src/bookings/bookings.service.js';
import { Clock } from '../src/common/clock.js';
import { PrismaService } from '../src/common/prisma.service.js';
import { MockPaymentProvider, PaymentProvider } from '../src/payments/payment.provider.js';
import { setupApp } from '../src/setup.js';

export const HOUR = 60 * 60 * 1000;
export const MINUTE = 60 * 1000;
/** Thursday 10 June 2027, 12:00 in Tashkent. */
export const NOON = new Date('2027-06-10T12:00:00+05:00');
const PASSWORD = 'correct horse battery';

export class FakeClock extends Clock {
  private current = NOON;
  override now(): Date {
    return new Date(this.current);
  }
  set(to: Date): void {
    this.current = to;
  }
  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

export type Agent = TestAgent;

export interface TestApp {
  app: NestExpressApplication;
  clock: FakeClock;
  prisma: PrismaService;
  provider: MockPaymentProvider;
  sms: LogSmsProvider;
  bookings: BookingsService;
  agent(): Agent;
  /** Creates a user straight in the database and returns a signed-in agent for them. */
  user(role: 'GUEST' | 'ADMIN', name?: string, native?: string): Promise<{ id: string; agent: Agent }>;
  /** Creates an approved host with a payout card, ready to be booked. */
  host(name: string, profile?: Record<string, unknown>): Promise<{ id: string; agent: Agent }>;
  reset(): Promise<void>;
  close(): Promise<void>;
}

let counter = 0;

export async function createTestApp(): Promise<TestApp> {
  const clock = new FakeClock();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Clock)
    .useValue(clock)
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
  setupApp(app);
  await app.init();

  const prisma = app.get(PrismaService);
  const provider = app.get(PaymentProvider) as MockPaymentProvider;
  const passwordHash = await hashPassword(PASSWORD);
  const agent = () => request.agent(app.getHttpServer());

  async function signIn(email: string): Promise<Agent> {
    const a = agent();
    await a.post('/auth/login').send({ email, password: PASSWORD }).expect(200);
    return a;
  }

  /** A guest is a visitor unless a test says otherwise: an Uzbek native language means the local tariff. */
  async function createUser(role: 'GUEST' | 'HOST' | 'ADMIN', name: string, native = role === 'GUEST' ? 'en' : 'uz') {
    const email = `${name.toLowerCase()}-${++counter}@test.local`;
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role,
        firstName: name,
        lastName: 'Testov',
        gender: 'MALE',
        birthYear: 1998,
        phone: `+99890${String(1_000_000 + counter)}`,
        phoneVerifiedAt: NOON,
        languages: { create: [{ code: native, level: 'NATIVE' }, { code: native === 'en' ? 'ru' : 'en', level: 'FLUENT' }] },
      },
    });
    return { id: user.id, email };
  }

  return {
    app,
    clock,
    prisma,
    provider,
    sms: app.get(SmsProvider) as LogSmsProvider,
    bookings: app.get(BookingsService),
    agent,
    async user(role, name = role === 'ADMIN' ? 'Admin' : 'Guest', native) {
      const { id, email } = await createUser(role, name, native);
      return { id, agent: await signIn(email) };
    },
    async host(name, profile = {}) {
      const { id, email } = await createUser('HOST', name);
      await prisma.hostProfile.create({
        data: {
          userId: id,
          bio: 'I was born here and know every courtyard of the old town.',
          interests: ['history', 'food'],
          city: 'samarkand',
          telegram: 'host_handle',
          verificationStatus: 'APPROVED',
          payoutCardToken: 'mock_card_test',
          payoutCardLast4: '4242',
          ...profile,
        },
      });
      return { id, agent: await signIn(email) };
    },
    async reset() {
      clock.set(NOON);
      provider.operations.length = 0;
      await prisma.$executeRawUnsafe('TRUNCATE TABLE "User" CASCADE');
    },
    async close() {
      await app.close();
    },
  };
}

/** A request body for a 3-hour tour for 2 adults, a child and an infant: $84.00 in summer. */
export function tour(hostId: string, startAt: Date, overrides: Record<string, unknown> = {}) {
  return {
    hostId,
    startAt: startAt.toISOString(),
    durationHours: 3,
    adults: 2,
    children: 1,
    infants: 1,
    meetingPoint: 'In front of the Registan ticket office',
    paymentToken: 'tok_test_visa',
    ...overrides,
  };
}

export const after = (ms: number, from: Date = NOON) => new Date(from.getTime() + ms);

/** A 1x1 transparent PNG. */
export const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
