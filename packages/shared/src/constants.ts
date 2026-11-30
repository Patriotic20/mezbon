export const ROLES = ['GUEST', 'HOST', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const GENDERS = ['MALE', 'FEMALE'] as const;
export type Gender = (typeof GENDERS)[number];

export const LANGUAGE_LEVELS = ['BASIC', 'CONVERSATIONAL', 'FLUENT', 'NATIVE'] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];

/** ISO 639-1 codes of the languages a user can list in their profile. */
export const LANGUAGE_CODES = [
  'uz', 'ru', 'en', 'tr', 'de', 'fr', 'es', 'it', 'zh', 'ko', 'ja', 'ar', 'fa', 'tg', 'kk',
  'pt', 'hi', 'pl', 'nl', 'uk',
] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export const VERIFICATION_STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const BOOKING_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'PAID_OUT',
  'DISPUTED',
  'REFUNDED',
  'DECLINED',
  'EXPIRED',
  'CANCELLED_BY_GUEST',
  'CANCELLED_BY_HOST',
  'NO_SHOW_GUEST',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** A request the host has not answered yet, or a tour that is still ahead. */
export const ACTIVE_BOOKING_STATUSES = ['PENDING', 'CONFIRMED'] as const satisfies readonly BookingStatus[];

export const PAYMENT_STATUSES = ['HELD', 'CAPTURED', 'RELEASED', 'REFUNDED', 'PARTIALLY_REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYOUT_STATUSES = ['SCHEDULED', 'SENT', 'CANCELLED'] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export const APPLICATION_STATUSES = ['PENDING', 'APPROVED', 'DECLINED', 'WITHDRAWN'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const COMPLAINT_STATUSES = ['OPEN', 'RESOLVED', 'REJECTED'] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const NOTIFICATION_TYPES = [
  'BOOKING_REQUEST',
  'BOOKING_CONFIRMED',
  'BOOKING_DECLINED',
  'BOOKING_EXPIRED',
  'BOOKING_CANCELLED',
  'BOOKING_COMPLETED',
  'GUEST_NO_SHOW',
  'PAYOUT_SENT',
  'NEW_MESSAGE',
  'NEW_REVIEW',
  'HOST_APPROVED',
  'HOST_REJECTED',
  'COMPLAINT_OPENED',
  'COMPLAINT_RESOLVED',
  /** Host: a guest posted an open request in your city. */
  'REQUEST_NEW',
  /** Guest: a host applied to your open request. */
  'APPLICATION_NEW',
  /** Host: the guest chose you. */
  'APPLICATION_APPROVED',
  /** Host: the guest chose someone else, or the request closed. */
  'APPLICATION_DECLINED',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Cities the MVP launches in, keyed by a stable slug. */
export const CITIES = {
  tashkent: { region: 'Toshkent', name: 'Toshkent' },
  samarkand: { region: 'Samarqand', name: 'Samarqand' },
  bukhara: { region: 'Buxoro', name: 'Buxoro' },
  khiva: { region: 'Xorazm', name: 'Xiva' },
  nukus: { region: 'Qoraqalpog‘iston', name: 'Nukus' },
  namangan: { region: 'Namangan', name: 'Namangan' },
} as const;
export type CitySlug = keyof typeof CITIES;
export const CITY_SLUGS = Object.keys(CITIES) as [CitySlug, ...CitySlug[]];

/** Uzbekistan has a single time zone with no daylight saving: UTC+5. */
export const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/** Calendar date (YYYY-MM-DD) of an instant in Tashkent time. */
export function tashkentDate(instant: Date): string {
  return new Date(instant.getTime() + TASHKENT_OFFSET_MS).toISOString().slice(0, 10);
}
