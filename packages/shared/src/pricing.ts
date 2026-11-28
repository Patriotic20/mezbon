import { TASHKENT_OFFSET_MS } from './constants.js';

export const DURATIONS = [2, 3, 4, 5, 6] as const;
export type DurationHours = (typeof DURATIONS)[number];

/** Price of a tour for one adult, in US cents. */
export const BASE_PRICE_CENTS: Record<DurationHours, number> = {
  2: 3000,
  3: 4200,
  4: 5200,
  5: 6000,
  6: 6800,
};

/** What the 1st..6th adult adds, as a percentage of the base price. */
export const ADULT_PCT = [100, 50, 40, 30, 20, 20] as const;
/** What each child aged 3-12 adds, as a percentage of the base price. */
export const CHILD_PCT = 50;
/** Adults plus children aged 3-12. Infants under 3 do not count. */
export const MAX_GROUP = 6;

export const PLATFORM_FEE_PCT = 30;
/** A host may move the recommended price by this much in either direction. */
export const HOST_MODIFIER_LIMIT_PCT = 30;
export const SEASON_PCT = { spring: 15, summer: 0, autumn: 15, winter: -15 } as const;
export const DEFAULT_UZS_PER_USD = 12_000;

export type PricingErrorCode =
  | 'INVALID_DURATION'
  | 'NO_ADULTS'
  | 'GROUP_TOO_LARGE'
  | 'INVALID_COUNT'
  | 'INVALID_MODIFIER';

export class PricingError extends Error {
  constructor(public readonly code: PricingErrorCode) {
    super(code);
    this.name = 'PricingError';
  }
}

export interface PriceInput {
  durationHours: number;
  adults: number;
  /** Children aged 3-12. */
  children?: number;
  /** Children under 3: free and outside the group limit. */
  infants?: number;
  /** Seasonal adjustment in percent, see {@link seasonPctForDate}. */
  seasonPct?: number;
  /** The host's own adjustment, -30..+30 percent. */
  hostModifierPct?: number;
  /** "All inclusive" costs (tickets, food, taxi). Passed to the host in full, no commission. */
  extrasCents?: number;
  uzsPerUsd?: number;
}

export interface PriceBreakdown {
  /** Table price for one adult. */
  baseCents: number;
  /** Base price after the season and the host's adjustment. */
  adjustedBaseCents: number;
  /** Sum of the per-person percentages, e.g. 2 adults + 1 child = 200. */
  groupPct: number;
  /** Price of the tour itself; the commission is taken from this. */
  tourCents: number;
  extrasCents: number;
  /** What the guest pays: tour + extras. */
  totalCents: number;
  platformFeeCents: number;
  /** The host's 70% of the tour price. */
  hostShareCents: number;
  /** What the host receives after a completed tour: share + extras. */
  hostPayoutCents: number;
  uzsPerUsd: number;
  /** What is charged to the card, in whole so'm. */
  totalUzs: number;
}

function isCount(n: number): boolean {
  return Number.isInteger(n) && n >= 0;
}

export function isDuration(hours: number): hours is DurationHours {
  return (DURATIONS as readonly number[]).includes(hours);
}

/** Seasonal adjustment for a tour starting at the given instant, by Tashkent calendar month. */
export function seasonPctForDate(start: Date): number {
  const month = new Date(start.getTime() + TASHKENT_OFFSET_MS).getUTCMonth() + 1;
  if (month >= 3 && month <= 5) return SEASON_PCT.spring;
  if (month >= 6 && month <= 8) return SEASON_PCT.summer;
  if (month >= 9 && month <= 11) return SEASON_PCT.autumn;
  return SEASON_PCT.winter;
}

export function usdCentsToUzs(cents: number, uzsPerUsd: number = DEFAULT_UZS_PER_USD): number {
  return Math.round((cents * uzsPerUsd) / 100);
}

/**
 * Price of a tour. The base price is adjusted for the season, then by the host,
 * and only then multiplied by the group, so every person is priced off the same base.
 */
export function calcPrice(input: PriceInput): PriceBreakdown {
  const {
    durationHours,
    adults,
    children = 0,
    infants = 0,
    seasonPct = 0,
    hostModifierPct = 0,
    extrasCents = 0,
    uzsPerUsd = DEFAULT_UZS_PER_USD,
  } = input;

  if (!isDuration(durationHours)) throw new PricingError('INVALID_DURATION');
  if (!isCount(adults) || !isCount(children) || !isCount(infants) || !isCount(extrasCents)) {
    throw new PricingError('INVALID_COUNT');
  }
  if (adults < 1) throw new PricingError('NO_ADULTS');
  if (adults + children > MAX_GROUP) throw new PricingError('GROUP_TOO_LARGE');
  if (!Number.isInteger(hostModifierPct) || Math.abs(hostModifierPct) > HOST_MODIFIER_LIMIT_PCT) {
    throw new PricingError('INVALID_MODIFIER');
  }

  const baseCents = BASE_PRICE_CENTS[durationHours];
  const adjustedBaseCents = Math.round(
    (baseCents * (100 + seasonPct) * (100 + hostModifierPct)) / 10_000,
  );

  let groupPct = children * CHILD_PCT;
  for (let i = 0; i < adults; i++) groupPct += ADULT_PCT[i] ?? 0;

  const tourCents = Math.round((adjustedBaseCents * groupPct) / 100);
  const platformFeeCents = Math.round((tourCents * PLATFORM_FEE_PCT) / 100);
  const hostShareCents = tourCents - platformFeeCents;
  const totalCents = tourCents + extrasCents;

  return {
    baseCents,
    adjustedBaseCents,
    groupPct,
    tourCents,
    extrasCents,
    totalCents,
    platformFeeCents,
    hostShareCents,
    hostPayoutCents: hostShareCents + extrasCents,
    uzsPerUsd,
    totalUzs: usdCentsToUzs(totalCents, uzsPerUsd),
  };
}

/** "84.00" for 8400. Formatting for display is left to the UI. */
export function centsToUsd(cents: number): string {
  return (cents / 100).toFixed(2);
}
