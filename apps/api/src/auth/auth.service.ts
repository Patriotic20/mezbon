import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { MINUTE_MS, type LoginInput, type RegisterInput } from '@mezbon/shared';
import { Clock } from '../common/clock.js';
import { badRequest, conflict, tooManyRequests, unauthorized } from '../common/errors.js';
import { PrismaService } from '../common/prisma.service.js';
import { hashPassword, verifyPassword } from './password.js';
import { SmsProvider } from './sms.provider.js';

const CODE_TTL_MS = 10 * MINUTE_MS;
const CODE_RESEND_AFTER_MS = MINUTE_MS;
const CODE_MAX_ATTEMPTS = 5;

const sha256 = (value: string) => createHash('sha256').update(value).digest();

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly sms: SmsProvider,
  ) {}

  async register(input: RegisterInput): Promise<string> {
    const taken = await this.prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
    if (taken) throw conflict('EMAIL_TAKEN');

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await hashPassword(input.password),
        role: input.role,
        firstName: input.firstName,
        gender: input.gender,
        languages: {
          create: [
            { code: input.nativeLanguage, level: 'NATIVE' as const },
            // How well they speak the second one is not asked at sign-up; the profile lets them correct it.
            ...(input.otherLanguage ? [{ code: input.otherLanguage, level: 'CONVERSATIONAL' as const }] : []),
          ],
        },
      },
      select: { id: true },
    });
    return user.id;
  }

  async login(input: LoginInput): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true, passwordHash: true },
    });
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw unauthorized('INVALID_CREDENTIALS');
    }
    return user.id;
  }

  async sendPhoneCode(userId: string, phone: string): Promise<void> {
    const now = this.clock.now();
    const owner = await this.prisma.user.findFirst({
      where: { phone, phoneVerifiedAt: { not: null }, id: { not: userId } },
      select: { id: true },
    });
    if (owner) throw conflict('PHONE_TAKEN');

    const recent = await this.prisma.phoneCode.findFirst({
      where: { userId, createdAt: { gt: new Date(now.getTime() - CODE_RESEND_AFTER_MS) } },
      select: { id: true },
    });
    if (recent) throw tooManyRequests('CODE_SENT_RECENTLY');

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.prisma.$transaction([
      this.prisma.phoneCode.deleteMany({ where: { userId } }),
      this.prisma.phoneCode.create({
        data: {
          userId,
          phone,
          codeHash: sha256(code).toString('hex'),
          expiresAt: new Date(now.getTime() + CODE_TTL_MS),
          createdAt: now,
        },
      }),
    ]);
    await this.sms.send(phone, `Mezbon: ${code}`);
  }

  async verifyPhone(userId: string, phone: string, code: string): Promise<void> {
    const now = this.clock.now();
    const entry = await this.prisma.phoneCode.findFirst({ where: { userId, phone }, orderBy: { createdAt: 'desc' } });
    if (!entry || entry.expiresAt <= now) throw badRequest('CODE_EXPIRED');
    if (entry.attempts >= CODE_MAX_ATTEMPTS) throw tooManyRequests('TOO_MANY_ATTEMPTS');

    const matches = timingSafeEqual(sha256(code), Buffer.from(entry.codeHash, 'hex'));
    if (!matches) {
      await this.prisma.phoneCode.update({ where: { id: entry.id }, data: { attempts: { increment: 1 } } });
      throw badRequest('CODE_INVALID');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { phone, phoneVerifiedAt: now } }),
      this.prisma.phoneCode.deleteMany({ where: { userId } }),
    ]);
  }
}
