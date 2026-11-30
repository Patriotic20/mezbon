import { Injectable } from '@nestjs/common';
import {
  ACTIVE_NOW_TTL_MS,
  calcPrice,
  HOUR_MS,
  requiresActiveNow,
  type HostProfileInput,
  type HostSearchInput,
  type PriceBreakdown,
  tariffForNativeLanguage,
  uzsPerUsdFor,
  type Tariff,
} from '@mezbon/shared';
import { Clock } from '../common/clock.js';
import { badRequest, conflict, notFound } from '../common/errors.js';
import { PERSON_SELECT, toPublicPerson } from '../common/person.js';
import { PrismaService } from '../common/prisma.service.js';
import { AppConfig } from '../config.js';
import type { HostProfile, Prisma } from '../generated/prisma/client.js';
import { PaymentsService } from '../payments/payments.service.js';

const PAGE_SIZE = 12;
/** Search ranks every candidate in memory; fine while a city has tens of hosts, not thousands. */
const MAX_CANDIDATES = 500;

export const HOST_SELECT = {
  ...PERSON_SELECT,
  lastName: true,
  languages: { select: { code: true, level: true }, orderBy: { code: 'asc' } },
  hostProfile: true,
} satisfies Prisma.UserSelect;

export type HostRow = Prisma.UserGetPayload<{ select: typeof HOST_SELECT }>;
export type ApprovedHost = HostRow & { hostProfile: HostProfile };

export interface TourGroup {
  durationHours: number;
  adults: number;
  children: number;
  infants?: number;
}

@Injectable()
export class HostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly config: AppConfig,
    private readonly payments: PaymentsService,
  ) {}

  /** What the given tour costs, with any host. Used for search results, quotes and bookings alike. */
  priceFor(group: TourGroup, tariff: Tariff): PriceBreakdown {
    return calcPrice({ ...group, uzsPerUsd: uzsPerUsdFor(tariff, this.config.uzsPerUsd) });
  }

  /**
   * The tariff a guest is priced at: local for those whose native language is
   * Uzbek, the visitor's tariff for everyone else and for anyone not signed in.
   */
  async tariffOf(userId: string | null | undefined): Promise<Tariff> {
    if (!userId) return 'FOREIGN';
    const native = await this.prisma.userLanguage.findFirst({ where: { userId, level: 'NATIVE' }, select: { code: true } });
    return tariffForNativeLanguage(native?.code);
  }

  isActiveNow(profile: Pick<HostProfile, 'activeNowUntil'>, now: Date): boolean {
    return profile.activeNowUntil !== null && profile.activeNowUntil > now;
  }

  /** Whether the host already has a confirmed tour overlapping the given time. */
  async isBusy(hostId: string, startAt: Date, endAt: Date): Promise<boolean> {
    const overlapping = await this.prisma.booking.count({
      where: { hostId, status: 'CONFIRMED', startAt: { lt: endAt }, endAt: { gt: startAt } },
    });
    return overlapping > 0;
  }

  toPublic(host: ApprovedHost, now: Date) {
    const p = host.hostProfile;
    return {
      ...toPublicPerson(host, now),
      lastName: host.lastName,
      languages: host.languages,
      city: p.city,
      bio: p.bio,
      interests: p.interests,
      ratingAvg: Math.round(p.ratingAvg * 100) / 100,
      ratingCount: p.ratingCount,
      avgResponseMinutes: p.responseCount > 0 ? Math.round(p.responseTotalMinutes / p.responseCount) : null,
      activeNow: this.isActiveNow(p, now),
    };
  }

  async search(input: HostSearchInput, viewerId?: string | null) {
    const now = this.clock.now();
    const startAt = input.startAt ?? now;
    const endAt = new Date(startAt.getTime() + input.durationHours * HOUR_MS);
    const soon = input.startAt !== undefined && requiresActiveNow(input.startAt.getTime() - now.getTime());

    const candidates = (await this.prisma.user.findMany({
      where: {
        ...(input.gender ? { gender: input.gender } : {}),
        ...(input.language ? { languages: { some: { code: input.language } } } : {}),
        hostProfile: {
          verificationStatus: 'APPROVED',
          ...(input.city ? { city: input.city } : {}),
          ...(soon ? { activeNowUntil: { gt: now } } : {}),
        },
        // A host with a confirmed tour at that time cannot take another one.
        ...(input.startAt
          ? { hostBookings: { none: { status: 'CONFIRMED', startAt: { lt: endAt }, endAt: { gt: startAt } } } }
          : {}),
      },
      select: HOST_SELECT,
      take: MAX_CANDIDATES,
    })) as ApprovedHost[];

    const hosts = candidates
      .map((host) => this.toPublic(host, now))
      .sort((a, b) => Number(b.activeNow) - Number(a.activeNow) || b.ratingAvg - a.ratingAvg || a.id.localeCompare(b.id));

    const offset = (input.page - 1) * PAGE_SIZE;
    return {
      items: hosts.slice(offset, offset + PAGE_SIZE),
      price: this.priceFor(input, await this.tariffOf(viewerId)),
      total: hosts.length,
      page: input.page,
      pageSize: PAGE_SIZE,
    };
  }

  /** A host as stored, for other services. Only approved hosts can be found or booked. */
  async requireApproved(hostId: string): Promise<ApprovedHost> {
    const host = await this.prisma.user.findUnique({ where: { id: hostId }, select: HOST_SELECT });
    if (!host?.hostProfile || host.hostProfile.verificationStatus !== 'APPROVED') throw notFound('HOST_NOT_FOUND');
    return host as ApprovedHost;
  }

  async getPublic(hostId: string) {
    return this.toPublic(await this.requireApproved(hostId), this.clock.now());
  }

  /** Up to three other hosts who could take the same tour, for a guest whose request fell through. */
  async similar(booking: {
    hostId: string | null;
    city: string | null;
    startAt: Date;
    durationHours: number;
    adults: number;
    children: number;
  }) {
    // An open request names its city; a booking made with one host is in that host's city.
    const city =
      booking.city ??
      (booking.hostId
        ? (await this.prisma.hostProfile.findUnique({ where: { userId: booking.hostId }, select: { city: true } }))?.city
        : null);
    if (!city || booking.startAt <= this.clock.now()) return [];
    const { items } = await this.search({
      city: city as HostSearchInput['city'],
      startAt: booking.startAt,
      durationHours: booking.durationHours,
      adults: booking.adults,
      children: booking.children,
      page: 1,
    });
    return items.filter((host) => host.id !== booking.hostId).slice(0, 3);
  }

  /** Creates or updates the signed-in user's host profile. A guest who fills it in becomes a host. */
  async saveProfile(userId: string, input: HostProfileInput): Promise<void> {
    const data = {
      ...input,
      instagram: input.instagram ?? null,
      telegram: input.telegram ?? null,
      whatsapp: input.whatsapp ?? null,
    };
    await this.prisma.$transaction([
      this.prisma.hostProfile.upsert({ where: { userId }, create: { userId, ...data }, update: data }),
      this.prisma.user.updateMany({ where: { id: userId, role: 'GUEST' }, data: { role: 'HOST' } }),
    ]);
  }

  /** Sends the profile to moderation once everything a host must provide is there. */
  async submit(userId: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { hostProfile: true, _count: { select: { languages: true } } },
    });
    const profile = user.hostProfile;
    if (!profile) throw badRequest('HOST_PROFILE_REQUIRED');
    if (profile.verificationStatus === 'PENDING' || profile.verificationStatus === 'APPROVED') {
      throw conflict('ALREADY_SUBMITTED');
    }

    const missing = [
      !user.lastName && 'lastName',
      // Confirming the number by SMS is switched off until an SMS gateway is connected.
      !user.phone && 'phone',
      !user.photoUrl && 'photo',
      !user.birthYear && 'birthYear',
      user._count.languages === 0 && 'languages',
      !profile.payoutCardToken && 'payoutCard',
    ].filter((field): field is string => typeof field === 'string');
    if (missing.length) throw badRequest('HOST_PROFILE_INCOMPLETE', { missing });

    await this.prisma.hostProfile.update({
      where: { userId },
      data: { verificationStatus: 'PENDING', rejectionReason: null },
    });
  }

  async setPayoutCard(userId: string, cardNumber: string): Promise<void> {
    const profile = await this.prisma.hostProfile.findUnique({ where: { userId }, select: { userId: true } });
    if (!profile) throw badRequest('HOST_PROFILE_REQUIRED');
    const { token, last4 } = await this.payments.tokenizeCard(cardNumber);
    await this.prisma.hostProfile.update({
      where: { userId },
      data: { payoutCardToken: token, payoutCardLast4: last4 },
    });
  }

  /** "Active now" switches itself off after a few hours, so a forgotten toggle does not attract requests. */
  async setActiveNow(userId: string, active: boolean): Promise<{ activeNowUntil: Date | null }> {
    const activeNowUntil = active ? new Date(this.clock.now().getTime() + ACTIVE_NOW_TTL_MS) : null;
    const { count } = await this.prisma.hostProfile.updateMany({
      where: { userId, verificationStatus: 'APPROVED' },
      data: { activeNowUntil },
    });
    if (count === 0) throw conflict('HOST_NOT_APPROVED');
    return { activeNowUntil };
  }

  /** Adds one answered request to the host's response-speed average. */
  async recordResponse(hostId: string, minutes: number): Promise<void> {
    await this.prisma.hostProfile.update({
      where: { userId: hostId },
      data: { responseCount: { increment: 1 }, responseTotalMinutes: { increment: Math.max(0, Math.round(minutes)) } },
    });
  }

  /** Counts a cancelled or lost tour against the host and refreshes the rating. */
  async penalize(hostId: string): Promise<void> {
    await this.prisma.hostProfile.update({ where: { userId: hostId }, data: { cancellationCount: { increment: 1 } } });
    await this.recalcRating(hostId);
  }

  /**
   * The shown rating is the average of guest reviews, where every tour the
   * host cancelled or failed to show up for counts as one extra 1-star rating.
   */
  async recalcRating(hostId: string): Promise<void> {
    const [reviews, profile] = await Promise.all([
      this.prisma.review.aggregate({ where: { hostId }, _sum: { rating: true }, _count: true }),
      this.prisma.hostProfile.findUniqueOrThrow({ where: { userId: hostId }, select: { cancellationCount: true } }),
    ]);
    const votes = reviews._count + profile.cancellationCount;
    const sum = (reviews._sum.rating ?? 0) + profile.cancellationCount;
    await this.prisma.hostProfile.update({
      where: { userId: hostId },
      data: { ratingAvg: votes === 0 ? 0 : sum / votes, ratingCount: reviews._count },
    });
  }
}
