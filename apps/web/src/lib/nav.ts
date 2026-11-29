"use client";

/**
 * next/navigation for pages that live under /[lang]: app paths are written
 * without the language (`/hosts`) and get the current one added (`/uz/hosts`).
 */
import {
  usePathname as useNextPathname,
  useRouter as useNextRouter,
  useParams,
  useSearchParams,
  notFound,
  redirect,
} from "next/navigation";
import { useMemo } from "react";
import { LOCALES, isLocale, type Locale } from "./locales";

export { useParams, useSearchParams, notFound, redirect };

const PREFIX = new RegExp(`^/(${LOCALES.join("|")})(?=[/?#]|$)`);

/** `/hosts` -> `/uz/hosts`; external links, hashes and already-prefixed paths are left alone. */
export function localizeHref(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//") || PREFIX.test(href)) return href;
  if (href.startsWith("/api/") || href.startsWith("/uploads/") || href.startsWith("/images/")) return href;
  const rest = href === "/" ? "" : href.startsWith("/#") || href.startsWith("/?") ? href.slice(1) : href;
  return `/${locale}${rest}`;
}

/** The path without the language: `/uz/hosts` -> `/hosts`. */
export function stripLocale(pathname: string): string {
  return pathname.replace(PREFIX, "") || "/";
}

export function useLocaleFromPath(): Locale {
  const params = useParams<{ lang?: string }>();
  return params.lang && isLocale(params.lang) ? params.lang : "uz";
}

export function useRouter() {
  const router = useNextRouter();
  const locale = useLocaleFromPath();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(localizeHref(href, locale), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(localizeHref(href, locale), options),
      prefetch: (href: string) => router.prefetch(localizeHref(href, locale)),
    }),
    [router, locale],
  );
}

/** The current path without the language prefix, so `pathname === "/hosts"` checks keep working. */
export function usePathname(): string {
  return stripLocale(useNextPathname() ?? "/");
}
