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
/** Everyone on the walk, infants included. Free does not mean unlimited: a host cannot look after more. */
export const MAX_PEOPLE = 10;

export const PLATFORM_FEE_PCT = 30;
export const DEFAULT_UZS_PER_USD = 12_000;

/**
 * Two tariffs share one table. A visitor pays the table price in dollars,
 * charged in so'm at the exchange rate. A local guest pays the same table at
 * 5 000 so'm for every table dollar: 150 000 so'm for the walk a visitor pays
 * 30$ for. A booking keeps the rate it was priced at, so every amount on it
 * (the host's share, a refund) turns into so'm with that same rate.
 */
export const LOCAL_UZS_PER_USD = 5_000;
export type Tariff = 'LOCAL' | 'FOREIGN';
/** A guest whose native language is Uzbek is priced as a local. */
export const LOCAL_NATIVE_LANGUAGE = 'uz';

export function tariffForNativeLanguage(code: string | null | undefined): Tariff {
  return code === LOCAL_NATIVE_LANGUAGE ? 'LOCAL' : 'FOREIGN';
}

/** So'm per table dollar under a tariff; `exchangeRate` is what a visitor's dollar costs today. */
export function uzsPerUsdFor(tariff: Tariff, exchangeRate: number = DEFAULT_UZS_PER_USD): number {
  return tariff === 'LOCAL' ? LOCAL_UZS_PER_USD : exchangeRate;
}

/** The tariff a booking was priced at, read back from the rate it keeps. */
export function tariffOfRate(uzsPerUsd: number): Tariff {
  return uzsPerUsd === LOCAL_UZS_PER_USD ? 'LOCAL' : 'FOREIGN';
}

export type PricingErrorCode = 'INVALID_DURATION' | 'NO_ADULTS' | 'GROUP_TOO_LARGE' | 'TOO_MANY_PEOPLE' | 'INVALID_COUNT';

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
  /** Children under 3: free and outside the limit of six, but inside the limit of ten people in all. */
  infants?: number;
  uzsPerUsd?: number;
}

export interface PriceBreakdown {
  /** Table price for one adult. */
  baseCents: number;
  /** Sum of the per-person percentages, e.g. 2 adults + 1 child = 200. */
  groupPct: number;
  /** What the guest pays. */
  totalCents: number;
  platformFeeCents: number;
  /** What the host receives after a completed tour: 70%. */
  hostShareCents: number;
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

export function usdCentsToUzs(cents: number, uzsPerUsd: number = DEFAULT_UZS_PER_USD): number {
  return Math.round((cents * uzsPerUsd) / 100);
}

/**
 * Price of a tour. It depends on the length and the group, and on nothing else:
 * every host costs the same at any time of year, so a guest chooses a person, not a price.
 */
export function calcPrice(input: PriceInput): PriceBreakdown {
  const { durationHours, adults, children = 0, infants = 0, uzsPerUsd = DEFAULT_UZS_PER_USD } = input;

  if (!isDuration(durationHours)) throw new PricingError('INVALID_DURATION');
  if (!isCount(adults) || !isCount(children) || !isCount(infants)) throw new PricingError('INVALID_COUNT');
  if (adults < 1) throw new PricingError('NO_ADULTS');
  if (adults + children > MAX_GROUP) throw new PricingError('GROUP_TOO_LARGE');
  if (adults + children + infants > MAX_PEOPLE) throw new PricingError('TOO_MANY_PEOPLE');

  const baseCents = BASE_PRICE_CENTS[durationHours];

  let groupPct = children * CHILD_PCT;
  for (let i = 0; i < adults; i++) groupPct += ADULT_PCT[i] ?? 0;

  const totalCents = Math.round((baseCents * groupPct) / 100);
  const platformFeeCents = Math.round((totalCents * PLATFORM_FEE_PCT) / 100);

  return {
    baseCents,
    groupPct,
    totalCents,
    platformFeeCents,
    hostShareCents: totalCents - platformFeeCents,
    uzsPerUsd,
    totalUzs: usdCentsToUzs(totalCents, uzsPerUsd),
  };
}

/** "84.00" for 8400. Formatting for display is left to the UI. */
export function centsToUsd(cents: number): string {
  return (cents / 100).toFixed(2);
}
