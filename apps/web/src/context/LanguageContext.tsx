"use client";

import React, { createContext, useCallback, useContext } from "react";
import { useRouter } from "next/navigation";
import { Locale, TRANSLATIONS, TranslationDictionary } from "@/lib/i18n";
import { LOCALE_COOKIE } from "@/lib/locales";
import { stripLocale } from "@/lib/nav";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "uz",
  setLocale: () => {},
  t: TRANSLATIONS.uz,
});

/**
 * The language comes from the URL (/uz, /en, /ru). Switching it moves to the
 * same page under the other prefix and remembers the choice for the next visit.
 */
export function LanguageProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const router = useRouter();

  const setLocale = useCallback(
    (next: Locale) => {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      // Read on click, not with usePathname(): this provider wraps every page, dynamic ones included.
      const rest = stripLocale(window.location.pathname);
      router.push(`/${next}${rest === "/" ? "" : rest}${window.location.search}`, { scroll: false });
    },
    [router],
  );

  const t = TRANSLATIONS[locale] as TranslationDictionary;

  return <LanguageContext.Provider value={{ locale, setLocale, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
