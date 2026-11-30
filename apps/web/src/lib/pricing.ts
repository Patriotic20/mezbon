import { LOCAL_UZS_PER_USD, tariffForNativeLanguage, tariffOfRate } from "@mezbon/shared";
import type { Party, PriceBreakdown, Tariff } from "@/lib/api/types";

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

/**
 * One table, two tariffs (packages/shared/src/pricing.ts): a visitor pays it in
 * dollars at the exchange rate, a local guest pays 5 000 so'm per table dollar.
 */
export function rateFor(tariff: Tariff): number {
  return tariff === "local" ? LOCAL_UZS_PER_USD : USD_TO_UZS;
}

/** Local for a guest whose native language is Uzbek. */
export function tariffForLanguage(code: string): Tariff {
  return tariffForNativeLanguage(code) === "LOCAL" ? "local" : "foreign";
}

/** The tariff a booking was priced at, from the rate the API sends with it. */
export function tariffOfBooking(uzsPerUsd: number): Tariff {
  return tariffOfRate(uzsPerUsd) === "LOCAL" ? "local" : "foreign";
}

const round2 = (n: number) => Math.round(n * 100) / 100;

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
  /** Whose price this is; a visitor's when omitted. */
  tariff?: Tariff;
  /** The rate of an existing booking, when it is known; otherwise the tariff's own. */
  uzsPerUsd?: number;
  tipUsd?: number;
}

/**
 * Price of a tour. One price for every host (no per-host rates); walking tours only. Worked example from the spec:
 * 3 h, 2 adults, 1 child (7), 1 infant → 63 + 21 + 0 = 84 USD; host 58.8, platform 25.2.
 */
export function quote(input: QuoteInput): PriceBreakdown {
  const recommended = BASE_PRICE_USD[input.durationHours];
  if (!recommended) throw new Error(`Unsupported duration ${input.durationHours}`);
  const base = recommended;

  const adultsUsd = round2(base * adultsMultiplier(input.party.adults));
  const childrenUsd = round2(base * CHILD_RATE * input.party.children);
  const tourUsd = round2(adultsUsd + childrenUsd);
  const tipUsd = round2(input.tipUsd ?? 0);
  const platformUsd = round2(tourUsd * PLATFORM_SHARE);
  const hostUsd = round2(tourUsd - platformUsd + tipUsd);
  const totalUsd = round2(tourUsd + tipUsd);
  const tariff = input.tariff ?? "foreign";
  const uzsPerUsd = input.uzsPerUsd ?? rateFor(tariff);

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
    totalUzs: Math.round(totalUsd * uzsPerUsd),
    tariff,
    uzsPerUsd,
  };
}

/** Cheapest tour (2 h, 1 adult), for cards. */
export function fromPrice(tariff: Tariff): PriceBreakdown {
  return quote({ durationHours: 2, party: { adults: 1, children: 0, infants: 0 }, tariff });
}

export function formatUsd(n: number): string {
  return `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

export function formatUzs(n: number, locale: string): string {
  const s = new Intl.NumberFormat(locale === "en" ? "en-US" : "ru-RU").format(n);
  return locale === "en" ? `${s} UZS` : `${s} so'm`.replace("so'm", locale === "ru" ? "сум" : "soʻm");
}

/**
 * An amount of a price the way its payer reads it: so'm under the local tariff,
 * dollars under the visitor's. `usd` is in table dollars, as every line of a breakdown is.
 */
export function formatMoney(usd: number, price: Pick<PriceBreakdown, "tariff" | "uzsPerUsd">, locale: string): string {
  return price.tariff === "local" ? formatUzs(Math.round(usd * price.uzsPerUsd), locale) : formatUsd(usd);
}

/** What a host is paid, always in so'm: that is the money that reaches their card. */
export function formatHostMoney(usd: number, price: Pick<PriceBreakdown, "uzsPerUsd">, locale: string): string {
  return formatUzs(Math.round(usd * price.uzsPerUsd), locale);
}
