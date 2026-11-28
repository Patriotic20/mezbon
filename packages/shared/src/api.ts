/**
 * The shapes the API sends over the wire, as the web app receives them.
 * Dates are ISO strings here. The API checks its own views against these
 * types at compile time (see apps/api/src/contract.ts), so the two cannot drift apart.
 */
import type {
  BookingStatus,
  CitySlug,
  ComplaintStatus,
  ExpenseMode,
  Gender,
  LanguageLevel,
  NotificationType,
  PaymentStatus,
  PayoutStatus,
  Role,
  VerificationStatus,
} from './constants.js';
import type { PriceBreakdown } from './pricing.js';

export interface ApiErrorBody {
  statusCode: number;
  /** Stable machine-readable code, e.g. `HOST_BUSY`. */
  code: string;
  message: string;
  details?: unknown;
}

export interface LanguageDto {
  code: string;
  level: LanguageLevel;
}

export interface PublicPersonDto {
  id: string;
  firstName: string;
  photoUrl: string | null;
  gender: Gender;
  age: number | null;
}

export interface HostProfileDto {
  userId: string;
  bio: string;
  interests: string[];
  city: string;
  instagram: string | null;
  telegram: string | null;
  whatsapp: string | null;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  ratingAvg: number;
  ratingCount: number;
  activeNowUntil: string | null;
  payoutCardLast4: string | null;
  priceModifierPct: number;
  expenseMode: ExpenseMode;
  extrasPerPersonCents: number;
}

export interface MeDto {
  id: string;
  email: string;
  role: Role;
  firstName: string;
  lastName: string | null;
  patronymic: string | null;
  phone: string | null;
  phoneVerified: boolean;
  photoUrl: string | null;
  birthYear: number | null;
  gender: Gender;
  languages: LanguageDto[];
  hostProfile: HostProfileDto | null;
}

export interface PublicHostDto extends PublicPersonDto {
  languages: LanguageDto[];
  city: string;
  bio: string;
  interests: string[];
  ratingAvg: number;
  ratingCount: number;
  avgResponseMinutes: number | null;
  activeNow: boolean;
  expenseMode: ExpenseMode;
  extrasPerPersonCents: number;
  priceModifierPct: number;
}

export interface HostSearchItemDto extends PublicHostDto {
  price: PriceBreakdown;
}

export interface HostSearchDto {
  items: HostSearchItemDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface QuoteDto {
  price: PriceBreakdown;
  expenseMode: ExpenseMode;
  respondBy: string | null;
  bookable: boolean;
  reason: 'TOO_LATE_TO_BOOK' | 'HOST_NOT_ACTIVE' | 'HOST_BUSY' | null;
}

export type BookingSide = 'guest' | 'host';
export type BookingAction = 'accept' | 'decline' | 'cancel' | 'complete' | 'no-show' | 'complaint' | 'review' | 'chat';

export interface ReviewDto {
  rating: number;
  text: string | null;
  createdAt: string;
}

export interface HostReviewDto extends ReviewDto {
  id: string;
  author: { firstName: string; photoUrl: string | null };
}

export interface BookingDto {
  id: string;
  side: BookingSide;
  status: BookingStatus;
  /** What the viewer may do right now; render buttons from this, not from the status. */
  actions: BookingAction[];
  startAt: string;
  endAt: string;
  durationHours: number;
  adults: number;
  children: number;
  infants: number;
  meetingPoint: string;
  note: string | null;
  expenseMode: ExpenseMode;
  city: string | null;
  price: {
    tourCents: number;
    extrasCents: number;
    totalCents: number;
    totalUzs: number;
    uzsPerUsd: number;
    /** Host side only. */
    hostShareCents?: number;
    platformFeeCents?: number;
  };
  respondBy: string;
  respondedAt: string | null;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  refundCents: number | null;
  createdAt: string;
  /** `contacts` is null until the host has confirmed. */
  guest: PublicPersonDto & { contacts: { phone: string | null } | null };
  host: PublicPersonDto & {
    contacts: { phone: string | null; instagram: string | null; telegram: string | null; whatsapp: string | null } | null;
  };
  review: ReviewDto | null;
  /** Host side only. */
  hostEarnedCents?: number | null;
  payout?: { status: PayoutStatus; amountCents: number; scheduledAt: string; sentAt: string | null } | null;
}

export interface MessageDto {
  id: string;
  bookingId: string;
  senderId: string;
  text: string;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationDto {
  id: string;
  type: NotificationType;
  payload: { bookingId?: string; [key: string]: string | number | null | undefined };
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListDto {
  items: NotificationDto[];
  unread: number;
}

// ------------------------------------------------------------------- admin

export interface AdminPartyDto {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string;
  phone: string | null;
}

export interface AdminHostDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  patronymic: string | null;
  phone: string | null;
  photoUrl: string | null;
  birthYear: number | null;
  gender: Gender;
  languages: LanguageDto[];
  hostProfile: HostProfileDto | null;
}

export interface AdminBookingDto {
  id: string;
  status: BookingStatus;
  startAt: string;
  durationHours: number;
  totalCents: number;
  refundCents: number | null;
  hostEarnedCents: number | null;
  platformEarnedCents: number | null;
  createdAt: string;
  guest: AdminPartyDto;
  host: AdminPartyDto;
  payment: { status: PaymentStatus; provider: string; amountUzs: number; refundedCents: number } | null;
  payout: { status: PayoutStatus; amountCents: number; scheduledAt: string; sentAt: string | null } | null;
}

export interface AdminComplaintDto {
  id: string;
  text: string;
  status: ComplaintStatus;
  resolution: string | null;
  createdAt: string;
  author: AdminPartyDto;
  booking: { id: string; status: BookingStatus; startAt: string; totalCents: number; guest: AdminPartyDto; host: AdminPartyDto };
}

export interface AdminPayoutDto {
  id: string;
  status: PayoutStatus;
  amountCents: number;
  scheduledAt: string;
  sentAt: string | null;
  host: AdminPartyDto;
  booking: { id: string; status: BookingStatus; startAt: string };
}

export type { CitySlug };
