/**
 * Domain types for the frontend, taken from the project spec
 * ("Mahalliy mezbon platformasi — loyiha tavsifi", 2026-11-28).
 * The backend contract in docs/API_CONTRACT.md uses the same shapes.
 */

export type Role = "guest" | "host";
export type Gender = "male" | "female";
export type LangLevel = "native" | "fluent" | "intermediate" | "basic";

export interface LanguageSkill {
  /** ISO 639-1, e.g. "uz", "ru", "en". */
  code: string;
  level: LangLevel;
}

export interface Socials {
  instagram?: string;
  telegram?: string;
  whatsapp?: string;
}

export type VerificationStatus = "pending" | "verified" | "rejected";

/** Public host card / profile. Phone is never public; see RequestContacts. */
export interface Host {
  id: string;
  firstName: string;
  lastName: string;
  patronymic: string;
  photoUrl: string;
  birthYear: number;
  gender: Gender;
  languages: LanguageSkill[];
  socials: Socials;
  bio: string;
  interests: string[];
  region: string;
  city: string;
  verification: VerificationStatus;
  rating: number;
  reviewsCount: number;
  /** Median minutes to answer a request. */
  responseMinutes: number;
  /** "Hozir faolman": receives 1–3 hour short-notice requests. */
  isActiveNow: boolean;
}

/** Private host fields, visible only to the host themself. */
export interface HostPrivate extends Host {
  phone: string;
  /** Payout card is stored as a token; only the masked number is shown. */
  payoutCardMasked: string | null;
  /** Moderation state: a draft or a rejected profile can be (re)sent for review. */
  review: "draft" | "pending" | "approved" | "rejected";
  rejectionReason: string | null;
}

export interface Guest {
  id: string;
  name: string;
  gender: Gender;
  phone?: string;
  photoUrl?: string;
  birthYear?: number;
  nativeLanguage: string;
  extraLanguage?: string;
  socials?: Socials;
}

export interface Session {
  token: string;
  role: Role;
  userId: string;
  displayName: string;
  photoUrl?: string;
  /** Platform staff: sees the moderation screen. */
  isAdmin?: boolean;
}

export interface Party {
  adults: number;
  /** Children aged 3–12. */
  children: number;
  /** Under 3, free, outside the 6-person limit. */
  infants: number;
}

/** Local = Uzcard/Humo, foreign = Visa/Mastercard/Apple Pay/Alipay+, russia = deposit + cash. */
export type PaymentRegion = "local" | "foreign" | "russia";

export type Tariff = "local" | "foreign";

export interface PriceBreakdown {
  durationHours: number;
  /** Base for 1 adult. Same for every host, all year round. */
  baseUsd: number;
  adultsUsd: number;
  childrenUsd: number;
  /** Tour price that the 70/30 split applies to. */
  tourUsd: number;
  tipUsd: number;
  totalUsd: number;
  hostUsd: number;
  platformUsd: number;
  totalUzs: number;
  /** Local: priced and shown in so'm. Foreign: priced in dollars, charged in so'm. */
  tariff: Tariff;
  /** So'm per table dollar this price was worked out at. */
  uzsPerUsd: number;
}

export type RequestStatus =
  | "pending" // open: hosts of the city can apply, guest picks one
  | "rejected" // legacy, no longer produced
  | "expired" // nobody applied in time, or the guest approved nobody before the tour
  | "confirmed" // guest approved a host: money captured, contacts open
  | "completed" // tour done (guest confirmed or 24 h passed)
  | "cancelled_by_guest"
  | "cancelled_by_host"
  | "guest_no_show"
  | "host_no_show"
  | "disputed";

export type PaymentStatus =
  | "held"
  | "hold_released"
  | "captured"
  | "released_to_host"
  | "refunded"
  | "partially_refunded"
  | "frozen";

export interface RequestContacts {
  hostPhone: string;
  guestPhone?: string;
  hostSocials: Socials;
}

/**
 * A guest's open request. Flow: guest posts city + language + wishes, every host
 * in that city is notified, hosts apply, the guest approves one applicant.
 * Host fields are filled only after approval.
 */
export interface TourRequest {
  id: string;
  guestId: string;
  guestName: string;
  hostId?: string;
  hostName?: string;
  hostPhotoUrl?: string;
  city: string;
  /** Language the guest needs, ISO 639-1. */
  language: string;
  /** What the guest wants to do, in their own words. */
  wishes: string;
  /** Optional preference; when unset, applicants are ranked by rating only. */
  hostGender?: Gender;
  /** YYYY-MM-DD, Asia/Tashkent. */
  date: string;
  /** HH:mm, Asia/Tashkent. */
  startTime: string;
  durationHours: number;
  party: Party;
  meetingPoint: string;
  paymentRegion: PaymentRegion;
  /** Tour price; the same whichever host is approved (no per-host rates). */
  price: PriceBreakdown;
  status: RequestStatus;
  /** "none" until a host is approved; then held/captured as before. */
  payment: PaymentStatus | "none";
  createdAt: string;
  /** Hosts can apply until this ISO time (window from booking-rules). */
  respondBy: string;
  applicationsCount: number;
  approvedApplicationId?: string;
  confirmedAt?: string;
  completedAt?: string;
  /** Present only once status is confirmed or later. */
  contacts?: RequestContacts;
  review?: { rating: number; text: string };
  tipUsd?: number;
  complaint?: string;
  refundUsd?: number;
}

export type ApplicationStatus = "pending" | "approved" | "declined" | "withdrawn";

/** A host's offer to take an open request. */
export interface Application {
  id: string;
  requestId: string;
  hostId: string;
  host: Host;
  /** Optional note from the host to the guest. */
  message?: string;
  /** Same as the request price (one price for all hosts). */
  price: PriceBreakdown;
  status: ApplicationStatus;
  createdAt: string;
}

/** Open request as a host sees it in their city feed. */
export interface OpenRequestForHost {
  request: TourRequest;
  /** Host's earnings (70%) if approved. */
  hostPrice: PriceBreakdown;
  /** Host speaks the requested language. */
  speaksLanguage: boolean;
  myApplication?: Application;
}

export interface ChatMessage {
  id: string;
  requestId: string;
  from: "guest" | "host" | "system";
  text: string;
  at: string;
}

export interface Review {
  id: string;
  hostId: string;
  guestName: string;
  rating: number;
  text: string;
  date: string;
}

export interface AppNotification {
  id: string;
  kind:
    | "request_new" // host: a new request in your city
    | "application_new" // guest: a host wants to host you
    | "application_approved" // host: the guest chose you
    | "application_declined" // host: the guest chose someone else
    | "request_confirmed"
    | "request_rejected"
    | "request_expired"
    | "request_cancelled"
    | "tour_completed"
    | "payout_released"
    | "booking_request"
    | "new_message"
    | "new_review"
    | "guest_no_show"
    | "host_approved"
    | "host_rejected"
    | "complaint_opened"
    | "complaint_resolved";
  requestId?: string;
  at: string;
  read: boolean;
}

export interface HostEarnings {
  /** Captured, waiting for tour end + 24 h. In so'm, like everything a host is paid. */
  inEscrowUzs: number;
  releasedUzs: number;
  /** Internal balance; commission for Russian guests is debited here. */
  balanceUsd: number;
  tipsUsd: number;
  payouts: { id: string; requestId: string; amountUzs: number; at: string }[];
}

export interface HostSearchFilters {
  city?: string;
  language?: string;
  gender?: Gender;
  activeNow?: boolean;
  sort?: "recommended" | "rating" | "response";
}

export interface RegisterGuestInput {
  role: "guest";
  name: string;
  gender: Gender;
  email: string;
  password: string;
  phone?: string;
  nativeLanguage: string;
  extraLanguage?: string;
}

export interface RegisterHostInput {
  role: "host";
  firstName: string;
  lastName: string;
  patronymic: string;
  email: string;
  password: string;
  phone: string;
  photoUrl: string;
  birthYear: number;
  gender: Gender;
  languages: LanguageSkill[];
  socials: Socials;
  bio: string;
  region: string;
  city: string;
}

export type RegisterInput = RegisterGuestInput | RegisterHostInput;

export interface CreateRequestInput {
  city: string;
  language: string;
  wishes: string;
  hostGender?: Gender;
  date: string;
  startTime: string;
  durationHours: number;
  party: Party;
  meetingPoint: string;
  paymentRegion: PaymentRegion;
}

export type HostProfileUpdate = Partial<
  Pick<
    HostPrivate,
    | "firstName"
    | "lastName"
    | "patronymic"
    | "photoUrl"
    | "birthYear"
    | "gender"
    | "languages"
    | "socials"
    | "bio"
    | "interests"
    | "region"
    | "city"
    | "phone"
  >
>;
