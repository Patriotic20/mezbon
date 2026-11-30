/** Cities the platform launches with. Keys are stable ids sent to the backend. */
export interface CityDef {
  id: string;
  region: { uz: string; en: string; ru: string };
  name: { uz: string; en: string; ru: string };
  image: string;
}

export const CITIES: CityDef[] = [
  {
    id: "tashkent",
    region: { uz: "Toshkent shahri", en: "Tashkent city", ru: "город Ташкент" },
    name: { uz: "Toshkent", en: "Tashkent", ru: "Ташкент" },
    image: "/images/loca/city-tashkent.webp",
  },
  {
    id: "samarkand",
    region: { uz: "Samarqand viloyati", en: "Samarkand region", ru: "Самаркандская область" },
    name: { uz: "Samarqand", en: "Samarkand", ru: "Самарканд" },
    image: "/images/loca/city-samarkand.webp",
  },
  {
    id: "bukhara",
    region: { uz: "Buxoro viloyati", en: "Bukhara region", ru: "Бухарская область" },
    name: { uz: "Buxoro", en: "Bukhara", ru: "Бухара" },
    image: "/images/loca/city-bukhara.webp",
  },
  {
    id: "khiva",
    region: { uz: "Xorazm viloyati", en: "Khorezm region", ru: "Хорезмская область" },
    name: { uz: "Xiva", en: "Khiva", ru: "Хива" },
    image: "/images/loca/sam-shohizinda.webp",
  },
  {
    id: "nukus",
    region: { uz: "Qoraqalpogʻiston", en: "Karakalpakstan", ru: "Каракалпакстан" },
    name: { uz: "Nukus", en: "Nukus", ru: "Нукус" },
    image: "/images/loca/city-nukus.webp",
  },
  {
    id: "namangan",
    region: { uz: "Namangan viloyati", en: "Namangan region", ru: "Наманганская область" },
    name: { uz: "Namangan", en: "Namangan", ru: "Наманган" },
    image: "/images/loca/city-namangan.webp",
  },
];

export function cityName(id: string, locale: "uz" | "en" | "ru"): string {
  return CITIES.find((c) => c.id === id)?.name[locale] ?? id;
}

export function cityRegion(id: string, locale: "uz" | "en" | "ru"): string {
  return CITIES.find((c) => c.id === id)?.region[locale] ?? "";
}

/** Languages a host can list; names are shown in the language itself. */
export const LANGUAGES: { code: string; native: string }[] = [
  { code: "uz", native: "Oʻzbekcha" },
  { code: "ru", native: "Русский" },
  { code: "en", native: "English" },
  { code: "de", native: "Deutsch" },
  { code: "fr", native: "Français" },
  { code: "es", native: "Español" },
  { code: "it", native: "Italiano" },
  { code: "tr", native: "Türkçe" },
  { code: "zh", native: "中文" },
  { code: "ko", native: "한국어" },
  { code: "ja", native: "日本語" },
  { code: "ar", native: "العربية" },
];

export function languageName(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.native ?? code;
}
