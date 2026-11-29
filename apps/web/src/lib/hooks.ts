"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { TASHKENT_OFFSET_MS, type MeDto } from "@mezbon/shared";
import { api, ApiError } from "./fetcher";
import { INTL_LOCALE, LOCALE_COOKIE, type Locale } from "./locales";

/** The signed-in user, or null for a visitor. */
export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => api<{ user: MeDto | null }>("/auth/session").then((session) => session.user),
    staleTime: 60_000,
  });
}

/** Prefixes an app path with the current language: `/hosts` -> `/en/hosts`. */
export function useHref() {
  const locale = useLocale();
  return useCallback((path: string) => `/${locale}${path === "/" ? "" : path}`, [locale]);
}

/** Turns any thrown value into a message in the visitor's language. */
export function useErrorText() {
  const t = useTranslations("errors");
  return useCallback(
    (err: unknown): string => {
      const code = err instanceof ApiError ? err.code : "NETWORK";
      return t.has(code) ? t(code) : t("UNKNOWN");
    },
    [t],
  );
}

const UZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const UZ_WEEKDAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

/**
 * Uzbek dates, written out by hand: browsers ship no Uzbek locale data, so
 * `Intl.DateTimeFormat("uz")` prints placeholders like "M12" instead of "dekabr".
 */
function uzbekDates() {
  // Tashkent is UTC+5 all year, so shifting the instant and reading UTC fields gives local time.
  const parts = (value: string | Date) => {
    const d = new Date(new Date(value).getTime() + TASHKENT_OFFSET_MS);
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      day: d.getUTCDate(),
      month: UZ_MONTHS[d.getUTCMonth()] ?? "",
      year: d.getUTCFullYear(),
      weekday: UZ_WEEKDAYS[d.getUTCDay()] ?? "",
      clock: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
    };
  };
  return {
    dateTime: (value: string | Date) => {
      const p = parts(value);
      return `${p.day}-${p.month.slice(0, 3)}, ${p.clock}`;
    },
    date: (value: string | Date) => {
      const p = parts(value);
      return `${p.day}-${p.month} ${p.year}, ${p.weekday}`;
    },
    time: (value: string | Date) => parts(value).clock,
  };
}

function intlDates(tag: string) {
  const zone = { timeZone: "Asia/Tashkent", hourCycle: "h23" } as const;
  const dateTime = new Intl.DateTimeFormat(tag, { ...zone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const date = new Intl.DateTimeFormat(tag, { timeZone: zone.timeZone, day: "numeric", month: "long", year: "numeric", weekday: "short" });
  const time = new Intl.DateTimeFormat(tag, { ...zone, hour: "2-digit", minute: "2-digit" });
  return {
    dateTime: (value: string | Date) => dateTime.format(new Date(value)),
    date: (value: string | Date) => date.format(new Date(value)),
    time: (value: string | Date) => time.format(new Date(value)),
  };
}

/** Money and dates, formatted for the current language and always in Tashkent time. */
export function useFormat() {
  const locale = useLocale() as Locale;
  return useMemo(() => {
    // Uzbek groups thousands with a space, as Russian does, and that locale every browser has.
    const number = new Intl.NumberFormat(locale === "uz" ? "ru-RU" : INTL_LOCALE[locale]);
    return {
      usd: (cents: number) => `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`,
      uzs: (amount: number) => number.format(amount),
      ...(locale === "uz" ? uzbekDates() : intlDates(INTL_LOCALE[locale])),
    };
  }, [locale]);
}

// One shared one-second clock for everything that shows time passing.
let clock = 0;
let clockTimer: ReturnType<typeof setInterval> | undefined;
const clockListeners = new Set<() => void>();

function subscribeToClock(listener: () => void): () => void {
  clockListeners.add(listener);
  if (clockTimer === undefined) {
    // The clock stood still while nobody was watching: catch up before ticking again.
    clock = Date.now();
    clockTimer = setInterval(() => {
      clock = Date.now();
      for (const notify of clockListeners) notify();
    }, 1000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0) {
      clearInterval(clockTimer);
      clockTimer = undefined;
    }
  };
}

const readClock = () => (clock ||= Date.now());
const noClock = () => 0;

/**
 * The current time in milliseconds, updated every second.
 * It is 0 while rendering on the server, where "now" has no meaning for the visitor.
 */
export function useNow(): number {
  return useSyncExternalStore(subscribeToClock, readClock, noClock);
}

/** Milliseconds left until `deadline`, ticking every second; 0 once it has passed. */
export function useCountdown(deadline: string | null): number {
  const now = useNow();
  if (!deadline || now === 0) return 0;
  return Math.max(0, new Date(deadline).getTime() - now);
}

/** Refetches everything that depends on who is signed in. */
export function useSessionChanged() {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries(), [queryClient]);
}

/**
 * Switches the interface language, keeping the visitor on the same page.
 * The address is read at call time: the header and footer are part of the
 * static shell and must not depend on the URL while they render.
 */
export function useChangeLocale() {
  const router = useRouter();
  return useCallback(
    (next: Locale) => {
      // Remembered for a year, so "/" opens in the same language next time.
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      const { pathname, search } = window.location;
      router.replace(pathname.replace(/^\/[a-z]{2}(?=\/|$)/, `/${next}`) + search);
    },
    [router],
  );
}
