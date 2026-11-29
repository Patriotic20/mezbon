import type { Party, PriceBreakdown } from "@/lib/api/types";

/** Recommended price for one adult, by tour length (spec, "Tariflar"). */
export const BASE_PRICE_USD: Record<number, number> = {
  2: 30,
  3: 42,
  4: 52,
  5: 60,
  6: 68,
};
export const DURATIONS = [2, 3, 4, 5, 6] as const;

/** Each next adult adds this share of the base: 2nd +50%, 3rd +40%, 4th +30%, 5th +20%, 6th +20%. */
export const EXTRA_ADULT_RATES = [0, 0.5, 0.4, 0.3, 0.2, 0.2];
/** Each child aged 3–12 adds 50% of the base. Under 3 is free. */
export const CHILD_RATE = 0.5;
export const MAX_GROUP = 6;

export const HOST_SHARE = 0.7;
export const PLATFORM_SHARE = 0.3;
export const USD_TO_UZS = 12_000;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Spring and autumn +15%, winter −15%, summer as listed. Month is 1–12. */
export function seasonFactorForMonth(month: number): number {
  if ([3, 4, 5, 9, 10, 11].includes(month)) return 1.15;
  if ([12, 1, 2].includes(month)) return 0.85;
  return 1;
}

export function seasonFactorForDate(isoDate: string): number {
  const month = Number(isoDate.slice(5, 7));
  return Number.isFinite(month) && month >= 1 ? seasonFactorForMonth(month) : 1;
}

export function groupSize(party: Party): number {
  return party.adults + party.children;
}

export function validateParty(party: Party): string | null {
  if (party.adults < 1) return "min_one_adult";
  if (party.children < 0 || party.infants < 0) return "invalid";
  if (groupSize(party) > MAX_GROUP) return "max_group";
  return null;
}

/** Multiplier on the base for N adults, e.g. 3 adults → 1 + 0.5 + 0.4 = 1.9. */
export function adultsMultiplier(adults: number): number {
  let m = 0;
  for (let i = 0; i < Math.min(adults, MAX_GROUP); i++) m += i === 0 ? 1 : EXTRA_ADULT_RATES[i];
  return m;
}

export interface QuoteInput {
  durationHours: number;
  party: Party;
  /** YYYY-MM-DD; omit to skip the seasonal factor. */
  date?: string;
  tipUsd?: number;
}

/**
 * Price of a tour. One price for every host (no per-host rates); walking tours only. Worked example from the spec:
 * 3 h, 2 adults, 1 child (7), 1 infant → 63 + 21 + 0 = 84 USD; host 58.8, platform 25.2.
 */
export function quote(input: QuoteInput): PriceBreakdown {
  const recommended = BASE_PRICE_USD[input.durationHours];
  if (!recommended) throw new Error(`Unsupported duration ${input.durationHours}`);
  const seasonFactor = input.date ? seasonFactorForDate(input.date) : 1;
  const base = recommended * seasonFactor;

  const adultsUsd = round2(base * adultsMultiplier(input.party.adults));
  const childrenUsd = round2(base * CHILD_RATE * input.party.children);
  const tourUsd = round2(adultsUsd + childrenUsd);
  const tipUsd = round2(input.tipUsd ?? 0);
  const platformUsd = round2(tourUsd * PLATFORM_SHARE);
  const hostUsd = round2(tourUsd - platformUsd + tipUsd);
  const totalUsd = round2(tourUsd + tipUsd);

  return {
    durationHours: input.durationHours,
    baseUsd: round2(base),
    adultsUsd,
    childrenUsd,
    tourUsd,
    tipUsd,
    totalUsd,
    hostUsd,
    platformUsd,
    totalUzs: Math.round(totalUsd * USD_TO_UZS),
    seasonFactor,
  };
}

/** Cheapest tour (2 h, 1 adult, no season), for cards. */
export function fromPriceUsd(): number {
  return quote({ durationHours: 2, party: { adults: 1, children: 0, infants: 0 } }).tourUsd;
}

export function formatUsd(n: number): string {
  return `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

export function formatUzs(n: number, locale: string): string {
  const s = new Intl.NumberFormat(locale === "en" ? "en-US" : "ru-RU").format(n);
  return locale === "en" ? `${s} UZS` : `${s} so'm`.replace("so'm", locale === "ru" ? "сум" : "soʻm");
}

