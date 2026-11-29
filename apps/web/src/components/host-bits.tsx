"use client";

import { BadgeCheck, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { calcPrice, CITY_SLUGS, DURATIONS, MAX_GROUP, seasonPctForDate, tashkentDate, type BookingStatus, type PriceBreakdown, type PublicHostDto } from "@mezbon/shared";
import { useNow } from "@/lib/hooks";
import { tashkentInstant } from "@/lib/api";
import { AppLink, Badge, Chip, Field, Input, Ruler, Select, Stars, Stepper, type Tone } from "./app-ui";

/** Today's date in Tashkent, known only in the browser (empty during server rendering). */
export function useToday(): string {
  const now = useNow();
  return now === 0 ? "" : tashkentDate(new Date(now));
}

export interface TourChoice {
  city: string;
  date: string;
  time: string;
  durationHours: number;
  adults: number;
  children: number;
}

export const DEFAULT_TOUR: TourChoice = { city: "", date: "", time: "10:00", durationHours: 3, adults: 2, children: 0 };

export function tourFromParams(params: URLSearchParams): TourChoice {
  const int = (key: string, fallback: number) => {
    const n = Number.parseInt(params.get(key) ?? "", 10);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    city: params.get("city") ?? "",
    date: params.get("date") ?? "",
    time: params.get("time") ?? DEFAULT_TOUR.time,
    durationHours: int("durationHours", DEFAULT_TOUR.durationHours),
    adults: int("adults", DEFAULT_TOUR.adults),
    children: int("children", DEFAULT_TOUR.children),
  };
}

export function tourToParams(tour: TourChoice): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(tour)) if (value !== "") params.set(key, String(value));
  return params;
}

/**
 * The price of the chosen tour, worked out in the browser with the same rules
 * the server uses, so it follows every tap without a round trip. Until a date
 * is picked, today's season applies. Null while rendering on the server.
 */
export function useTourPrice(tour: Pick<TourChoice, "date" | "time" | "durationHours" | "adults" | "children">, infants = 0): PriceBreakdown | null {
  const now = useNow();
  const start = tashkentInstant(tour.date, tour.time) ?? (now === 0 ? null : new Date(now));
  if (!start) return null;
  try {
    return calcPrice({ durationHours: tour.durationHours, adults: tour.adults, children: tour.children, infants, seasonPct: seasonPctForDate(start) });
  } catch {
    // An impossible group, e.g. from a hand-edited link: there is nothing to show.
    return null;
  }
}

/** City, date, time, length and group: the questions every search and request starts with. */
export function TourFields({ value, onChange, withCity = true }: { value: TourChoice; onChange: (patch: Partial<TourChoice>) => void; withCity?: boolean }) {
  const t = useTranslations();
  const today = useToday();
  return (
    <>
      {withCity && (
        <Field label={t("common.city")}>
          <Select value={value.city} onChange={(e) => onChange({ city: e.target.value })}>
            <option value="">{t("common.anyCity")}</option>
            {CITY_SLUGS.map((slug) => (
              <option key={slug} value={slug}>
                {t(`cities.${slug}`)}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label={t("common.date")}>
        <Input type="date" min={today} value={value.date} onChange={(e) => onChange({ date: e.target.value })} />
      </Field>
      <Field label={t("common.time")} hint={t("common.tashkentTime")}>
        <Input type="time" step={900} value={value.time} onChange={(e) => onChange({ time: e.target.value })} />
      </Field>
      <Field label={`${t("common.duration")}: ${t("common.hours", { count: value.durationHours })}`}>
        <Ruler value={value.durationHours} values={DURATIONS} onChange={(durationHours) => onChange({ durationHours })} />
      </Field>
      <div className="col-span-full flex flex-wrap gap-x-6 gap-y-3">
        <div>
          <span className="mb-2 block text-sm font-semibold text-ink">{t("common.adults")}</span>
          <Stepper label={t("common.adults")} value={value.adults} min={1} max={MAX_GROUP - value.children} onChange={(adults) => onChange({ adults })} />
        </div>
        <div>
          <span className="mb-2 block text-sm font-semibold text-ink">{t("common.children")}</span>
          <Stepper label={t("common.children")} value={value.children} min={0} max={MAX_GROUP - value.adults} onChange={(children) => onChange({ children })} />
        </div>
      </div>
    </>
  );
}

/** One row of pills to pick a city; "all" clears the choice. */
export function CityChips({ value, onChange, counts, className }: { value: string; onChange: (city: string) => void; counts?: Record<string, number>; className?: string }) {
  const t = useTranslations();
  const options = [{ slug: "", label: t("common.allCities") }, ...CITY_SLUGS.map((slug) => ({ slug: slug as string, label: t(`cities.${slug}`) }))];
  return (
    <div role="group" aria-label={t("common.city")} className={`-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 ${className ?? ""}`}>
      {options.map((option) => (
        <Chip key={option.slug} on={value === option.slug} onClick={() => onChange(option.slug)}>
          {option.label}
          {counts && <span className="tabular-nums opacity-70">{counts[option.slug] ?? 0}</span>}
        </Chip>
      ))}
    </div>
  );
}

export function HostFacts({ host }: { host: PublicHostDto }) {
  const t = useTranslations();
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      {host.ratingCount > 0 ? (
        <>
          <Stars value={host.ratingAvg} className="text-ink" />
          <span>{t("hosts.reviews", { count: host.ratingCount })}</span>
        </>
      ) : (
        <Badge tone="info">{t("hosts.newHost")}</Badge>
      )}
      {host.activeNow && <ActiveNowBadge />}
      {host.avgResponseMinutes !== null && <span>· {t("hosts.responds", { minutes: Math.max(1, host.avgResponseMinutes) })}</span>}
    </div>
  );
}

function ActiveNowBadge({ className }: { className?: string }) {
  const t = useTranslations("hosts");
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-sun px-3 py-1.5 text-xs font-bold text-ink ${className ?? ""}`}>
      <span className="size-2 rounded-full bg-ink" aria-hidden />
      {t("activeNow")}
    </span>
  );
}

/**
 * The host's portrait, or their initial on a brand gradient until they upload one.
 * A plain <img>: uploaded photos are served by the API through a rewrite, which
 * next/image has nothing to optimise against.
 */
export function HostPortrait({ host, className }: { host: Pick<PublicHostDto, "firstName" | "photoUrl">; className?: string }) {
  if (host.photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={host.photoUrl} alt={host.firstName} loading="lazy" className={`absolute inset-0 size-full object-cover object-[center_22%] ${className ?? ""}`} />;
  }
  return (
    <span aria-hidden className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand-400 to-brand-deep font-display text-[7rem] font-extrabold text-white/90">
      {host.firstName.slice(0, 1).toUpperCase()}
    </span>
  );
}

/** A host in a list: the portrait leads, the facts sit on glass over it. */
/**
 * `price` is a ready label ("$72.45", "from $30"). The price is the same with
 * every host, so the card only repeats what the page already states.
 */
export function HostCard({ host, query, price }: { host: PublicHostDto; query: string; price?: string }) {
  const t = useTranslations();
  return (
    <li className="group flex flex-col">
      <AppLink href={`/hosts/${host.id}${query ? `?${query}` : ""}`} className="relative block aspect-[4/5] overflow-hidden rounded-3xl text-white">
        <HostPortrait host={host} className="transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
        {price && <span className="glass absolute right-3 top-3 rounded-full px-3.5 py-1.5 text-sm font-semibold tabular-nums">{price}</span>}
        {host.activeNow && <ActiveNowBadge className="absolute left-3 top-3" />}
        <span className="glass absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-[18px] px-4 py-3">
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 font-display text-xl font-bold leading-tight">
              <span className="truncate">
                {host.firstName}
                {host.age !== null && `, ${host.age}`}
              </span>
              {/* Only hosts who passed moderation are ever listed. */}
              <BadgeCheck className="size-5 shrink-0 text-sun" aria-label={t("hosts.verified")} />
            </span>
            <span className="block truncate text-sm text-white/90">{t.has(`cities.${host.city}`) ? t(`cities.${host.city}`) : host.city}</span>
          </span>
          {host.ratingCount > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums">
              <Star className="size-4 fill-sun text-sun" aria-hidden />
              {host.ratingAvg.toFixed(1)}
            </span>
          )}
        </span>
      </AppLink>
      <p className="mt-4 line-clamp-2 leading-snug text-ink">{host.bio}</p>
      <p className="mt-2 text-sm text-muted-foreground">{host.languages.map((l) => (t.has(`languages.${l.code}`) ? t(`languages.${l.code}`) : l.code)).join(", ")}</p>
      {host.avgResponseMinutes !== null && <p className="mt-1 text-sm text-muted-foreground">{t("hosts.responds", { minutes: Math.max(1, host.avgResponseMinutes) })}</p>}
    </li>
  );
}

const STATUS_TONE: Record<BookingStatus, Tone> = {
  PENDING: "warning",
  CONFIRMED: "success",
  COMPLETED: "info",
  PAID_OUT: "info",
  DISPUTED: "danger",
  REFUNDED: "neutral",
  DECLINED: "neutral",
  EXPIRED: "neutral",
  CANCELLED_BY_GUEST: "neutral",
  CANCELLED_BY_HOST: "neutral",
  NO_SHOW_GUEST: "neutral",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const t = useTranslations("status");
  return <Badge tone={STATUS_TONE[status]}>{t(status)}</Badge>;
}
