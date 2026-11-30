export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "mz_locale";

export const LOCALE_NAMES: Record<Locale, string> = { uz: "O‘zbekcha", ru: "Русский", en: "English" };
/** BCP 47 tags for Intl formatting. */
export const INTL_LOCALE: Record<Locale, string> = { uz: "uz-Latn-UZ", ru: "ru-RU", en: "en-GB" };

export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

const loaders = {
  uz: () => import("../messages/uz.json").then((m) => m.default),
  ru: () => import("../messages/ru.json").then((m) => m.default),
  en: () => import("../messages/en.json").then((m) => m.default),
};

export const loadMessages = (locale: Locale) => loaders[locale]();
