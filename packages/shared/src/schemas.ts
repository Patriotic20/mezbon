import { z } from 'zod';
import {
  CITY_SLUGS,
  EXPENSE_MODES,
  GENDERS,
  LANGUAGE_CODES,
  LANGUAGE_LEVELS,
} from './constants.js';
import { DURATIONS, HOST_MODIFIER_LIMIT_PCT, MAX_GROUP } from './pricing.js';

const name = z.string().trim().min(1).max(80);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

export const registerSchema = z.object({
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(['GUEST', 'HOST']),
  firstName: name,
  gender: z.enum(GENDERS),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const languageSchema = z.object({
  code: z.enum(LANGUAGE_CODES),
  level: z.enum(LANGUAGE_LEVELS),
});
export type LanguageInput = z.infer<typeof languageSchema>;

const currentYear = () => new Date().getUTCFullYear();

export const updateMeSchema = z.object({
  firstName: name.optional(),
  lastName: optionalText(80),
  patronymic: optionalText(80),
  birthYear: z
    .number()
    .int()
    .min(1920)
    .refine((y) => y <= currentYear() - 16, 'TOO_YOUNG')
    .nullable()
    .optional(),
  gender: z.enum(GENDERS).optional(),
  languages: z
    .array(languageSchema)
    .max(10)
    .refine((list) => new Set(list.map((l) => l.code)).size === list.length, 'DUPLICATE_LANGUAGE')
    .optional(),
});
export type UpdateMeInput = z.infer<typeof updateMeSchema>;

export const phoneSchema = z.object({
  phone: z.string().trim().regex(/^\+[1-9]\d{8,14}$/, 'INVALID_PHONE'),
});
export const phoneVerifySchema = phoneSchema.extend({
  code: z.string().trim().regex(/^\d{6}$/, 'INVALID_CODE'),
});

export const hostProfileSchema = z.object({
  bio: z.string().trim().min(30).max(2000),
  interests: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  city: z.enum(CITY_SLUGS),
  instagram: optionalText(60),
  telegram: optionalText(60),
  whatsapp: optionalText(20),
  priceModifierPct: z.number().int().min(-HOST_MODIFIER_LIMIT_PCT).max(HOST_MODIFIER_LIMIT_PCT).default(0),
  expenseMode: z.enum(EXPENSE_MODES).default('WALK_ONLY'),
  /** Only used with ALL_INCLUSIVE: tickets, food and taxi per person, in US cents. */
  extrasPerPersonCents: z.number().int().min(0).max(50_000).default(0),
});
export type HostProfileInput = z.infer<typeof hostProfileSchema>;

export const payoutCardSchema = z.object({
  cardNumber: z
    .string()
    .transform((v) => v.replace(/\s+/g, ''))
    .pipe(z.string().regex(/^\d{16}$/, 'INVALID_CARD')),
});

export const activeNowSchema = z.object({ active: z.boolean() });

const group = {
  durationHours: z.coerce.number().refine((h) => (DURATIONS as readonly number[]).includes(h), 'INVALID_DURATION'),
  adults: z.coerce.number().int().min(1).max(MAX_GROUP),
  children: z.coerce.number().int().min(0).max(MAX_GROUP - 1).default(0),
  infants: z.coerce.number().int().min(0).max(6).default(0),
};

const groupFits = (v: { adults: number; children: number }) => v.adults + v.children <= MAX_GROUP;

export const hostSearchSchema = z.object({
  city: z.enum(CITY_SLUGS).optional(),
  /** Planned start of the tour; narrows the search to hosts who can take it. */
  startAt: z.coerce.date().optional(),
  durationHours: group.durationHours.default(2),
  adults: group.adults.default(1),
  children: group.children,
  language: z.enum(LANGUAGE_CODES).optional(),
  gender: z.enum(GENDERS).optional(),
  maxPriceCents: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
});
export type HostSearchInput = z.infer<typeof hostSearchSchema>;

export const quoteSchema = z
  .object({
    hostId: z.string().min(1),
    startAt: z.coerce.date(),
    ...group,
  })
  .refine(groupFits, { message: 'GROUP_TOO_LARGE', path: ['adults'] });
export type QuoteInput = z.infer<typeof quoteSchema>;

export const createBookingSchema = z
  .object({
    hostId: z.string().min(1),
    startAt: z.coerce.date(),
    ...group,
    meetingPoint: z.string().trim().min(3).max(300),
    note: optionalText(1000),
    /** Card token from the payment widget. The mock provider accepts any non-empty value. */
    paymentToken: z.string().min(1).max(200),
  })
  .refine(groupFits, { message: 'GROUP_TOO_LARGE', path: ['adults'] });
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const cancelSchema = z.object({ reason: optionalText(500) });

export const messageSchema = z.object({ text: z.string().trim().min(1).max(2000) });

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  text: optionalText(2000),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const complaintSchema = z.object({ text: z.string().trim().min(10).max(4000) });

export const hostDecisionSchema = z.object({
  approve: z.boolean(),
  reason: optionalText(500),
});

export const complaintDecisionSchema = z.object({
  /** In whose favour: the guest is refunded in full, or the host is paid as usual. */
  inFavourOf: z.enum(['GUEST', 'HOST']),
  resolution: z.string().trim().min(3).max(2000),
});
