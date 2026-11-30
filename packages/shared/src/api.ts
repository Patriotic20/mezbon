/**
 * The shapes the API sends over the wire, as the web app receives them.
 * Dates are ISO strings here. The API checks its own views against these
 * types at compile time (see apps/api/src/contract.ts), so the two cannot drift apart.
 */
import type {
  ApplicationStatus,
  BookingStatus,
  CitySlug,
  ComplaintStatus,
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
  /** A host works under their full name; a guest is only ever shown by first name. */
  lastName: string | null;
  languages: LanguageDto[];
  city: string;
  bio: string;
  interests: string[];
  ratingAvg: number;
  ratingCount: number;
  avgResponseMinutes: number | null;
  activeNow: boolean;
}

export interface HostSearchDto {
  items: PublicHostDto[];
  /** The price of the tour searched for. It is the same with every host. */
  price: PriceBreakdown;
  total: number;
  page: number;
  pageSize: number;
}

export interface QuoteDto {
  price: PriceBreakdown;
  respondBy: string | null;
  bookable: boolean;
  reason: 'TOO_LATE_TO_BOOK' | 'HOST_NOT_ACTIVE' | 'HOST_BUSY' | null;
}

export type BookingSide = 'guest' | 'host';
export type BookingAction =
  | 'accept'
  | 'decline'
  | 'cancel'
  | 'complete'
  | 'no-show'
  | 'complaint'
  | 'review'
  | 'chat'
  /** Open request: the guest may pick one of the hosts who applied. */
  | 'approve';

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
  city: string | null;
  /** Open requests: what the guest asked for. Null on a booking made with one host. */
  language: string | null;
  wishes: string | null;
  hostGender: Gender | null;
  /** True when the booking started as an open request. */
  open: boolean;
  /** Hosts who have applied and not withdrawn. */
  applicationsCount: number;
  price: {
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
  /** Null while an open request waits for the guest to approve a host. */
  host:
    | (PublicPersonDto & {
        contacts: { phone: string | null; instagram: string | null; telegram: string | null; whatsapp: string | null } | null;
      })
    | null;
  review: ReviewDto | null;
  /** Host side only. */
  hostEarnedCents?: number | null;
  payout?: { status: PayoutStatus; amountCents: number; scheduledAt: string; sentAt: string | null } | null;
}

export interface ApplicationDto {
  id: string;
  bookingId: string;
  status: ApplicationStatus;
  message: string | null;
  createdAt: string;
  host: PublicHostDto;
  /** Guest side: the host speaks the language and is of the gender asked for. */
  matchesNeeds: boolean;
}

/** An open request in a host's city, as that host sees it in their feed. */
export interface OpenRequestDto {
  id: string;
  city: string;
  language: string;
  wishes: string;
  hostGender: Gender | null;
  startAt: string;
  endAt: string;
  durationHours: number;
  adults: number;
  children: number;
  infants: number;
  meetingPoint: string;
  /** What this host would receive: the same for every host. */
  hostShareCents: number;
  totalCents: number;
  uzsPerUsd: number;
  /** Applications are accepted until then. */
  respondBy: string;
  createdAt: string;
  applicationsCount: number;
  guest: PublicPersonDto;
  speaksLanguage: boolean;
  myApplication: { id: string; status: ApplicationStatus; message: string | null; createdAt: string } | null;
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
  /** Null for an open request no host has been approved for yet. */
  host: AdminPartyDto | null;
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
  booking: { id: string; status: BookingStatus; startAt: string; totalCents: number; guest: AdminPartyDto; host: AdminPartyDto | null };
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
