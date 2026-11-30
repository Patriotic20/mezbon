"use client";

/**
 * The Meezbon.uz pages talk to the `ApiClient` interface (./client.ts). This
 * implementation answers it from the real NestJS API (`/api/*`, session in
 * httpOnly cookies), translating the API's DTOs (@mezbon/shared) into the
 * shapes the pages were built against (./types.ts) and back.
 */
import {
  LANGUAGE_CODES,
  TASHKENT_OFFSET_MS,
  type ApplicationDto,
  type BookingDto,
  type BookingStatus,
  type HostReviewDto,
  type HostSearchDto,
  type LanguageLevel,
  type MeDto,
  type MessageDto,
  type NotificationListDto,
  type NotificationType,
  type OpenRequestDto,
  type PublicHostDto,
} from "@mezbon/shared";
import { api as call, ApiError as FetchError } from "@/lib/fetcher";
import { quote, tariffOfBooking } from "@/lib/pricing";
import { cityRegion } from "@/lib/geo";
import { ApiError, type ApiClient, type Me } from "./client";
import type {
  AppNotification,
  Application,
  ChatMessage,
  Gender,
  Host,
  HostEarnings,
  HostPrivate,
  LangLevel,
  OpenRequestForHost,
  PaymentStatus,
  PriceBreakdown,
  RequestStatus,
  Review,
  Session,
  TourRequest,
} from "./types";

/** No payment system is connected yet: the API's test provider accepts this token. */
const TEST_CARD_TOKEN = "tok_test_card";

// ------------------------------------------------------------------ errors

/** API codes the pages already have copy for, under the names they use. */
const CODE_MAP: Record<string, string> = {
  INVALID_CREDENTIALS: "invalid_credentials",
  EMAIL_TAKEN: "email_taken",
  UNAUTHENTICATED: "unauthorized",
  FORBIDDEN: "forbidden",
  NOT_FOUND: "not_found",
  BOOKING_NOT_FOUND: "not_found",
  HOST_NOT_FOUND: "host_not_found",
  TOO_LATE_TO_BOOK: "too_soon",
  TOO_MANY_REQUESTS: "too_many_active_requests",
  NO_HOSTS_IN_CITY: "no_hosts_in_city",
  NO_ACTIVE_HOSTS_IN_CITY: "no_active_hosts_in_city",
  APPLICATIONS_CLOSED: "applications_closed",
  ALREADY_APPLIED: "already_applied",
  NOT_OPEN: "not_open",
  APPLICATION_NOT_AVAILABLE: "application_not_available",
  APPLICATION_NOT_FOUND: "not_found",
  HOST_NOT_ACTIVE: "host_not_active_for_short_notice",
  HOST_BUSY: "host_busy",
  PAYMENT_DECLINED: "payment_declined",
  HOST_PROFILE_INCOMPLETE: "host_profile_incomplete",
  HOST_NOT_APPROVED: "host_not_approved",
  IMAGE_TOO_LARGE: "image_too_large",
  UNSUPPORTED_IMAGE: "unsupported_image",
  ACTION_NOT_ALLOWED: "not_cancellable",
};

/** zod messages inside VALIDATION_FAILED that have their own copy. */
const VALIDATION_MAP: Record<string, string> = {
  GROUP_TOO_LARGE: "max_group",
  TOO_MANY_PEOPLE: "max_people",
  INVALID_PHONE: "invalid_phone",
  INVALID_CARD: "invalid_card",
};

function translateError(err: unknown): never {
  if (err instanceof FetchError) {
    if (err.code === "VALIDATION_FAILED" && Array.isArray(err.details)) {
      for (const issue of err.details as { path?: string; message?: string }[]) {
        if (issue.message && VALIDATION_MAP[issue.message]) throw new ApiError(VALIDATION_MAP[issue.message]);
        if (issue.path === "bio") throw new ApiError("bio_too_short");
        if (issue.path === "password") throw new ApiError("password_too_short");
        if (issue.path === "phone") throw new ApiError("invalid_phone");
        if (issue.path === "wishes") throw new ApiError("wishes_required");
      }
    }
    throw new ApiError(CODE_MAP[err.code] ?? err.code.toLowerCase());
  }
  throw err;
}

async function request<T>(path: string, options?: Parameters<typeof call>[1]): Promise<T> {
  try {
    return await call<T>(path, options);
  } catch (err) {
    translateError(err);
  }
}

// ------------------------------------------------------------- conversions

const LEVEL_IN: Record<LanguageLevel, LangLevel> = {
  NATIVE: "native",
  FLUENT: "fluent",
  CONVERSATIONAL: "intermediate",
  BASIC: "basic",
};
const LEVEL_OUT: Record<LangLevel, LanguageLevel> = {
  native: "NATIVE",
  fluent: "FLUENT",
  intermediate: "CONVERSATIONAL",
  basic: "BASIC",
};

const genderIn = (g: "MALE" | "FEMALE"): Gender => (g === "MALE" ? "male" : "female");
const genderOut = (g: Gender) => (g === "male" ? ("MALE" as const) : ("FEMALE" as const));
const isLanguageCode = (code: string) => (LANGUAGE_CODES as readonly string[]).includes(code);

/** Photo URL, or a neutral portrait so image components always have a source. */
const photo = (url: string | null | undefined) => url || "/images/loca/hosts/placeholder.svg";

/** Tashkent calendar date and clock time of an instant. */
function tashkentParts(iso: string): { date: string; time: string } {
  const shifted = new Date(new Date(iso).getTime() + TASHKENT_OFFSET_MS).toISOString();
  return { date: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}

function tashkentIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00+05:00`).toISOString();
}

function priceOf(
  b: { durationHours: number; adults: number; children: number; infants: number; startAt: string },
  totalCents: number,
  uzsPerUsd: number,
  hostShareCents?: number,
  uzs?: number,
): PriceBreakdown {
  const base = quote({
    durationHours: b.durationHours,
    party: { adults: b.adults, children: b.children, infants: b.infants },
    tariff: tariffOfBooking(uzsPerUsd),
    uzsPerUsd,
  });
  // The breakdown lines are for display; the totals are what the API charged.
  const totalUsd = totalCents / 100;
  const hostUsd = hostShareCents !== undefined ? hostShareCents / 100 : Math.round(totalCents * 0.7) / 100;
  return {
    ...base,
    tourUsd: totalUsd,
    totalUsd,
    hostUsd,
    platformUsd: Math.round((totalUsd - hostUsd) * 100) / 100,
    totalUzs: uzs ?? base.totalUzs,
  };
}

function hostFromPublic(h: PublicHostDto): Host {
  const now = new Date().getFullYear();
  return {
    id: h.id,
    firstName: h.firstName,
    // A host works under their full name; the API sends it with the public profile.
    lastName: h.lastName ?? "",
    patronymic: "",
    photoUrl: photo(h.photoUrl),
    birthYear: h.age === null ? 0 : now - h.age,
    gender: genderIn(h.gender),
    languages: h.languages.map((l) => ({ code: l.code, level: LEVEL_IN[l.level] })),
    socials: {},
    bio: h.bio,
    interests: h.interests,
    region: cityRegion(h.city, "uz"),
    city: h.city,
    verification: "verified",
    rating: h.ratingAvg,
    reviewsCount: h.ratingCount,
    responseMinutes: h.avgResponseMinutes ?? 0,
    isActiveNow: h.activeNow,
  };
}

const REVIEW_STATE = { DRAFT: "draft", PENDING: "pending", APPROVED: "approved", REJECTED: "rejected" } as const;

function hostFromMe(me: MeDto): HostPrivate {
  const p = me.hostProfile;
  const review = p ? REVIEW_STATE[p.verificationStatus] : "draft";
  return {
    id: me.id,
    firstName: me.firstName,
    lastName: me.lastName ?? "",
    patronymic: me.patronymic ?? "",
    photoUrl: photo(me.photoUrl),
    birthYear: me.birthYear ?? 0,
    gender: genderIn(me.gender),
    languages: me.languages.map((l) => ({ code: l.code, level: LEVEL_IN[l.level] })),
    socials: {
      instagram: p?.instagram ?? undefined,
      telegram: p?.telegram ?? undefined,
      whatsapp: p?.whatsapp ?? undefined,
    },
    bio: p?.bio ?? "",
    interests: p?.interests ?? [],
    region: p ? cityRegion(p.city, "uz") : "",
    city: p?.city ?? "",
    verification: review === "approved" ? "verified" : review === "rejected" ? "rejected" : "pending",
    rating: p ? Math.round(p.ratingAvg * 10) / 10 : 0,
    reviewsCount: p?.ratingCount ?? 0,
    responseMinutes: 0,
    isActiveNow: p?.activeNowUntil ? new Date(p.activeNowUntil).getTime() > Date.now() : false,
    phone: me.phone ?? "",
    payoutCardMasked: p?.payoutCardLast4 ? `•••• ${p.payoutCardLast4}` : null,
    review,
    rejectionReason: p?.rejectionReason ?? null,
  };
}

function sessionFromMe(me: MeDto): Session {
  return {
    token: "",
    role: me.role === "HOST" ? "host" : "guest",
    userId: me.id,
    displayName: [me.firstName, me.role === "HOST" ? me.lastName : null].filter(Boolean).join(" "),
    photoUrl: me.photoUrl ?? undefined,
    isAdmin: me.role === "ADMIN",
  };
}

function meFromDto(me: MeDto): Me {
  const session = sessionFromMe(me);
  if (session.role === "host") return { session, host: hostFromMe(me) };
  const native = me.languages.find((l) => l.level === "NATIVE") ?? me.languages[0];
  const extra = me.languages.find((l) => l !== native);
  return {
    session,
    guest: {
      id: me.id,
      name: me.firstName,
      gender: genderIn(me.gender),
      phone: me.phone ?? undefined,
      photoUrl: me.photoUrl ?? undefined,
      birthYear: me.birthYear ?? undefined,
      nativeLanguage: native?.code ?? "en",
      extraLanguage: extra?.code,
    },
  };
}

const STATUS: Record<BookingStatus, RequestStatus> = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  COMPLETED: "completed",
  PAID_OUT: "completed",
  DISPUTED: "disputed",
  // A complaint decided for the guest: the host did not deliver the tour.
  REFUNDED: "host_no_show",
  DECLINED: "rejected",
  EXPIRED: "expired",
  CANCELLED_BY_GUEST: "cancelled_by_guest",
  CANCELLED_BY_HOST: "cancelled_by_host",
  NO_SHOW_GUEST: "guest_no_show",
};

function paymentOf(b: BookingDto): PaymentStatus | "none" {
  switch (b.status) {
    case "PENDING":
      return b.open ? "none" : "held";
    case "CONFIRMED":
      return "captured";
    case "COMPLETED":
    case "PAID_OUT":
    case "NO_SHOW_GUEST":
      return "released_to_host";
    case "DISPUTED":
      return "frozen";
    case "DECLINED":
    case "EXPIRED":
      return b.open ? "none" : "hold_released";
    default:
      if (b.refundCents === null || b.confirmedAt === null) return b.open ? "none" : "hold_released";
      return b.refundCents >= b.price.totalCents ? "refunded" : "partially_refunded";
  }
}

function requestFromBooking(b: BookingDto): TourRequest {
  const { date, time } = tashkentParts(b.startAt);
  const host = b.host;
  return {
    id: b.id,
    guestId: b.guest.id,
    guestName: b.guest.firstName,
    hostId: host?.id,
    hostName: host?.firstName,
    hostPhotoUrl: host ? photo(host.photoUrl) : undefined,
    city: b.city ?? "",
    language: b.language ?? "",
    wishes: b.wishes ?? b.note ?? "",
    hostGender: b.hostGender ? genderIn(b.hostGender) : undefined,
    date,
    startTime: time,
    durationHours: b.durationHours,
    party: { adults: b.adults, children: b.children, infants: b.infants },
    meetingPoint: b.meetingPoint,
    paymentRegion: "local",
    price: priceOf(b, b.price.totalCents, b.price.uzsPerUsd, b.price.hostShareCents, b.price.totalUzs),
    status: STATUS[b.status],
    payment: paymentOf(b),
    createdAt: b.createdAt,
    respondBy: b.respondBy,
    applicationsCount: b.applicationsCount,
    confirmedAt: b.confirmedAt ?? undefined,
    completedAt: b.completedAt ?? undefined,
    contacts: host?.contacts
      ? {
          hostPhone: host.contacts.phone ?? "",
          guestPhone: b.guest.contacts?.phone ?? undefined,
          hostSocials: {
            instagram: host.contacts.instagram ?? undefined,
            telegram: host.contacts.telegram ?? undefined,
            whatsapp: host.contacts.whatsapp ?? undefined,
          },
        }
      : undefined,
    review: b.review ? { rating: b.review.rating, text: b.review.text ?? "" } : undefined,
    refundUsd: b.refundCents === null ? undefined : b.refundCents / 100,
  };
}

function requestFromOpen(o: OpenRequestDto): TourRequest {
  const { date, time } = tashkentParts(o.startAt);
  return {
    id: o.id,
    guestId: o.guest.id,
    guestName: o.guest.firstName,
    city: o.city,
    language: o.language,
    wishes: o.wishes,
    hostGender: o.hostGender ? genderIn(o.hostGender) : undefined,
    date,
    startTime: time,
    durationHours: o.durationHours,
    party: { adults: o.adults, children: o.children, infants: o.infants },
    meetingPoint: o.meetingPoint,
    paymentRegion: "local",
    price: priceOf(o, o.totalCents, o.uzsPerUsd, o.hostShareCents),
    status: "pending",
    payment: "none",
    createdAt: o.createdAt,
    respondBy: o.respondBy,
    applicationsCount: o.applicationsCount,
  };
}

const NOTIFICATION_KIND: Record<NotificationType, AppNotification["kind"]> = {
  BOOKING_REQUEST: "booking_request",
  BOOKING_CONFIRMED: "request_confirmed",
  BOOKING_DECLINED: "request_rejected",
  BOOKING_EXPIRED: "request_expired",
  BOOKING_CANCELLED: "request_cancelled",
  BOOKING_COMPLETED: "tour_completed",
  GUEST_NO_SHOW: "guest_no_show",
  PAYOUT_SENT: "payout_released",
  NEW_MESSAGE: "new_message",
  NEW_REVIEW: "new_review",
  HOST_APPROVED: "host_approved",
  HOST_REJECTED: "host_rejected",
  COMPLAINT_OPENED: "complaint_opened",
  COMPLAINT_RESOLVED: "complaint_resolved",
  REQUEST_NEW: "request_new",
  APPLICATION_NEW: "application_new",
  APPLICATION_APPROVED: "application_approved",
  APPLICATION_DECLINED: "application_declined",
};

/** International format the API accepts: +998901234567. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  const plus = digits.startsWith("+") ? digits : `+${digits}`;
  if (!/^\+[1-9]\d{8,14}$/.test(plus)) throw new ApiError("invalid_phone");
  return plus;
}

async function dataUrlToFile(dataUrl: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], "photo.jpg", { type: blob.type || "image/jpeg" });
}

// ---------------------------------------------------------------- state

/** Who is signed in, remembered from the last session call; decides guest vs host lists. */
let currentRole: Session["role"] | null = null;
/** Bookings seen recently: chat needs to know which participant is the guest. */
const bookingGuest = new Map<string, string>();

function signalSession() {
  window.dispatchEvent(new Event("mezbon-session-change"));
}

async function getMe(): Promise<MeDto | null> {
  const { user } = await request<{ user: MeDto | null }>("/auth/session");
  currentRole = user ? sessionFromMe(user).role : null;
  return user;
}

async function getBooking(id: string): Promise<BookingDto> {
  const b = await request<BookingDto>(`/bookings/${id}`);
  bookingGuest.set(b.id, b.guest.id);
  return b;
}

async function listAllHosts(query: Record<string, string | undefined>): Promise<PublicHostDto[]> {
  const items: PublicHostDto[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await request<HostSearchDto>("/hosts", { query: { ...query, page } });
    items.push(...res.items);
    if (items.length >= res.total || res.items.length === 0) break;
  }
  return items;
}

async function saveHostProfile(me: MeDto, patch: Partial<HostPrivate>): Promise<void> {
  const p = me.hostProfile;
  await request("/me/host-profile", {
    method: "PUT",
    body: {
      bio: patch.bio ?? p?.bio ?? "",
      interests: patch.interests ?? p?.interests ?? [],
      city: patch.city ?? p?.city,
      instagram: patch.socials ? (patch.socials.instagram ?? null) : (p?.instagram ?? null),
      telegram: patch.socials ? (patch.socials.telegram ?? null) : (p?.telegram ?? null),
      whatsapp: patch.socials ? (patch.socials.whatsapp ?? null) : (p?.whatsapp ?? null),
    },
  });
}

// ------------------------------------------------------------------ the API

export const mezbonApi: ApiClient & {
  setPayoutCard(cardNumber: string): Promise<HostPrivate>;
  submitForReview(): Promise<HostPrivate>;
  uploadPhoto(dataUrl: string): Promise<void>;
} = {
  mode: "http",

  async login(email, password) {
    const me = await request<MeDto>("/auth/login", { method: "POST", body: { email, password } });
    currentRole = sessionFromMe(me).role;
    signalSession();
    return sessionFromMe(me);
  },

  async register(input) {
    if (input.password.length < 8) throw new ApiError("password_too_short");
    if (input.role === "host") {
      // Checked here, before the account exists, so a mistake does not leave a half-made host behind.
      if (input.bio.trim().length < 30) throw new ApiError("bio_too_short");
      const phone = normalizePhone(input.phone);
      // The API asks every new account for a native language; the full list with levels follows below.
      const spoken = input.languages.filter((l) => isLanguageCode(l.code));
      const native = spoken.find((l) => l.level === "native") ?? spoken[0];
      if (!native) throw new ApiError("validation_failed");
      await request<MeDto>("/auth/register", {
        method: "POST",
        body: {
          email: input.email,
          password: input.password,
          role: "HOST",
          firstName: input.firstName,
          gender: genderOut(input.gender),
          nativeLanguage: native.code,
        },
      });
      await request("/me", {
        method: "PATCH",
        body: {
          lastName: input.lastName,
          patronymic: input.patronymic || null,
          birthYear: input.birthYear,
          phone,
          languages: input.languages
            .filter((l) => isLanguageCode(l.code))
            .map((l) => ({ code: l.code, level: LEVEL_OUT[l.level] })),
        },
      });
      if (input.photoUrl) await mezbonApi.uploadPhoto(input.photoUrl);
      await request("/me/host-profile", {
        method: "PUT",
        body: {
          bio: input.bio,
          interests: [],
          city: input.city,
          instagram: input.socials.instagram ?? null,
          telegram: input.socials.telegram ?? null,
          whatsapp: input.socials.whatsapp ?? null,
        },
      });
    } else {
      const phone = input.phone ? normalizePhone(input.phone) : undefined;
      if (!isLanguageCode(input.nativeLanguage)) throw new ApiError("validation_failed");
      const other = input.extraLanguage && input.extraLanguage !== input.nativeLanguage && isLanguageCode(input.extraLanguage) ? input.extraLanguage : undefined;
      // The API saves both languages with the account, so only the phone is left to add.
      await request<MeDto>("/auth/register", {
        method: "POST",
        body: {
          email: input.email,
          password: input.password,
          role: "GUEST",
          firstName: input.name,
          gender: genderOut(input.gender),
          nativeLanguage: input.nativeLanguage,
          otherLanguage: other,
        },
      });
      if (phone) await request("/me", { method: "PATCH", body: { phone } });
    }
    const me = await getMe();
    signalSession();
    if (!me) throw new ApiError("unauthorized");
    return sessionFromMe(me);
  },

  async me() {
    const me = await getMe().catch(() => null);
    return me ? meFromDto(me) : null;
  },

  async logout() {
    await request("/auth/logout", { method: "POST" }).catch(() => undefined);
    currentRole = null;
    signalSession();
  },

  // ---------------------------------------------------------- catalogue

  async listHosts(f) {
    const hosts = (
      await listAllHosts({
        city: f.city || undefined,
        language: f.language && isLanguageCode(f.language) ? f.language : undefined,
        gender: f.gender ? genderOut(f.gender) : undefined,
      })
    ).map(hostFromPublic);
    const list = f.activeNow ? hosts.filter((h) => h.isActiveNow) : hosts;
    const sort = f.sort ?? "recommended";
    return [...list].sort((a, b) => {
      if (sort === "rating") return b.rating - a.rating;
      if (sort === "response") return (a.responseMinutes || 1e9) - (b.responseMinutes || 1e9);
      return Number(b.isActiveNow) - Number(a.isActiveNow) || b.rating * b.reviewsCount - a.rating * a.reviewsCount;
    });
  },

  async getHost(id) {
    try {
      return hostFromPublic(await request<PublicHostDto>(`/hosts/${id}`));
    } catch {
      return null;
    }
  },

  async listReviews(hostId) {
    const rows = await request<HostReviewDto[]>(`/hosts/${hostId}/reviews`).catch(() => []);
    return rows.map(
      (r): Review => ({
        id: r.id,
        hostId,
        guestName: r.author.firstName,
        rating: r.rating,
        text: r.text ?? "",
        date: r.createdAt.slice(0, 10),
      }),
    );
  },

  // ----------------------------------------------------------- requests

  async createRequest(input) {
    if (!input.city) throw new ApiError("city_required");
    if (!input.language) throw new ApiError("language_required");
    if (input.wishes.trim().length < 3) throw new ApiError("wishes_required");
    const b = await request<BookingDto>("/open-requests", {
      method: "POST",
      body: {
        city: input.city,
        language: input.language,
        wishes: input.wishes,
        hostGender: input.hostGender ? genderOut(input.hostGender) : null,
        startAt: tashkentIso(input.date, input.startTime),
        durationHours: input.durationHours,
        adults: input.party.adults,
        children: input.party.children,
        infants: input.party.infants,
        meetingPoint: input.meetingPoint,
      },
    });
    bookingGuest.set(b.id, b.guest.id);
    return requestFromBooking(b);
  },

  async listMyRequests() {
    if (currentRole === null) await getMe().catch(() => null);
    const side = currentRole === "host" ? "host" : "guest";
    const rows = await request<BookingDto[]>("/bookings", { query: { side } });
    for (const b of rows) bookingGuest.set(b.id, b.guest.id);
    return rows.map(requestFromBooking);
  },

  async getRequest(id) {
    try {
      return requestFromBooking(await getBooking(id));
    } catch {
      return null;
    }
  },

  async similarHosts(id) {
    const rows = await request<PublicHostDto[]>(`/bookings/${id}/similar-hosts`).catch(() => []);
    return rows.map(hostFromPublic);
  },

  async listApplications(id) {
    const [rows, booking] = await Promise.all([
      request<ApplicationDto[]>(`/bookings/${id}/applications`).catch(() => [] as ApplicationDto[]),
      getBooking(id),
    ]);
    const price = requestFromBooking(booking).price;
    return rows.map(
      (a): Application => ({
        id: a.id,
        requestId: a.bookingId,
        hostId: a.host.id,
        host: hostFromPublic(a.host),
        message: a.message ?? undefined,
        price,
        status: a.status === "PENDING" ? "pending" : a.status === "APPROVED" ? "approved" : a.status === "DECLINED" ? "declined" : "withdrawn",
        createdAt: a.createdAt,
      }),
    );
  },

  async approveApplication(id, applicationId) {
    const b = await request<BookingDto>(`/bookings/${id}/applications/${applicationId}/approve`, {
      method: "POST",
      body: { paymentToken: TEST_CARD_TOKEN },
    });
    return requestFromBooking(b);
  },

  // ------------------------------------------------------- guest actions

  async cancelRequest(id) {
    return requestFromBooking(await request<BookingDto>(`/bookings/${id}/cancel`, { method: "POST", body: {} }));
  },

  async confirmTourCompleted(id) {
    return requestFromBooking(await request<BookingDto>(`/bookings/${id}/complete`, { method: "POST" }));
  },

  async reviewRequest(id, rating, text) {
    await request(`/bookings/${id}/review`, { method: "POST", body: { rating, text: text || null } });
    return requestFromBooking(await getBooking(id));
  },

  async tip() {
    // Tips are not part of the API yet; the pages do not offer them.
    throw new ApiError("not_supported");
  },

  async complain(id, text) {
    return requestFromBooking(await request<BookingDto>(`/bookings/${id}/complaint`, { method: "POST", body: { text } }));
  },

  // ---------------------------------------------------------------- chat

  async listMessages(requestId) {
    const [rows, guestId] = await Promise.all([
      request<MessageDto[]>(`/bookings/${requestId}/messages`),
      bookingGuest.get(requestId) ?? getBooking(requestId).then((b) => b.guest.id),
    ]);
    return rows.map(
      (m): ChatMessage => ({
        id: m.id,
        requestId: m.bookingId,
        from: m.senderId === guestId ? "guest" : "host",
        text: m.text,
        at: m.createdAt,
      }),
    );
  },

  async sendMessage(requestId, text) {
    const m = await request<MessageDto>(`/bookings/${requestId}/messages`, { method: "POST", body: { text } });
    const guestId = bookingGuest.get(requestId) ?? (await getBooking(requestId)).guest.id;
    return { id: m.id, requestId, from: m.senderId === guestId ? "guest" : "host", text: m.text, at: m.createdAt };
  },

  // -------------------------------------------------------- host actions

  async setActiveNow(active) {
    await request("/me/host-profile/active-now", { method: "PATCH", body: { active } });
    const me = await getMe();
    if (!me) throw new ApiError("unauthorized");
    return hostFromMe(me);
  },

  async listOpenRequestsForHost() {
    const rows = await request<OpenRequestDto[]>("/open-requests").catch(() => [] as OpenRequestDto[]);
    return rows.map((o): OpenRequestForHost => {
      const r = requestFromOpen(o);
      return {
        request: r,
        hostPrice: r.price,
        speaksLanguage: o.speaksLanguage,
        myApplication: o.myApplication
          ? {
              id: o.myApplication.id,
              requestId: o.id,
              hostId: "",
              host: undefined as unknown as Host,
              message: o.myApplication.message ?? undefined,
              price: r.price,
              status: o.myApplication.status === "PENDING" ? "pending" : o.myApplication.status === "APPROVED" ? "approved" : "declined",
              createdAt: o.myApplication.createdAt,
            }
          : undefined,
      };
    });
  },

  async applyToRequest(id, message) {
    await request(`/open-requests/${id}/applications`, { method: "POST", body: { message: message?.trim() || null } });
    const mine = (await mezbonApi.listOpenRequestsForHost()).find((o) => o.request.id === id)?.myApplication;
    if (!mine) throw new ApiError("application_not_available");
    return mine;
  },

  async withdrawApplication(id) {
    await request(`/open-requests/${id}/applications/mine`, { method: "DELETE" });
  },

  async hostCancel(id) {
    return requestFromBooking(await request<BookingDto>(`/bookings/${id}/cancel`, { method: "POST", body: {} }));
  },

  async markGuestNoShow(id) {
    return requestFromBooking(await request<BookingDto>(`/bookings/${id}/no-show`, { method: "POST" }));
  },

  async getEarnings(): Promise<HostEarnings> {
    const rows = await request<BookingDto[]>("/bookings", { query: { side: "host" } });
    // Bookings are priced at different rates (a local guest's and a visitor's), so they only add up in so'm.
    const uzs = (b: BookingDto, cents: number) => Math.round((cents * b.price.uzsPerUsd) / 100);
    const sent = rows.filter((b) => b.payout?.status === "SENT");
    return {
      inEscrowUzs: rows.filter((b) => b.status === "CONFIRMED").reduce((sum, b) => sum + uzs(b, b.price.hostShareCents ?? 0), 0),
      releasedUzs: sent.reduce((sum, b) => sum + uzs(b, b.payout?.amountCents ?? 0), 0),
      balanceUsd: 0,
      tipsUsd: 0,
      payouts: sent.map((b) => ({
        id: b.id,
        requestId: b.id,
        amountUzs: uzs(b, b.payout?.amountCents ?? 0),
        at: b.payout?.sentAt ?? b.payout?.scheduledAt ?? b.createdAt,
      })),
    };
  },

  async updateHostProfile(patch) {
    const me = await getMe();
    if (!me) throw new ApiError("unauthorized");
    const personal: Record<string, unknown> = {};
    if (patch.firstName !== undefined) personal.firstName = patch.firstName;
    if (patch.lastName !== undefined) personal.lastName = patch.lastName || null;
    if (patch.patronymic !== undefined) personal.patronymic = patch.patronymic || null;
    if (patch.birthYear) personal.birthYear = patch.birthYear;
    if (patch.gender) personal.gender = genderOut(patch.gender);
    if (patch.phone) personal.phone = normalizePhone(patch.phone);
    if (patch.languages) {
      personal.languages = patch.languages
        .filter((l) => isLanguageCode(l.code))
        .map((l) => ({ code: l.code, level: LEVEL_OUT[l.level] }));
    }
    if (Object.keys(personal).length) await request("/me", { method: "PATCH", body: personal });
    if (patch.photoUrl?.startsWith("data:")) await mezbonApi.uploadPhoto(patch.photoUrl);
    if (patch.bio !== undefined || patch.interests || patch.city || patch.socials) {
      if ((patch.bio ?? me.hostProfile?.bio ?? "").trim().length < 30) throw new ApiError("bio_too_short");
      await saveHostProfile(me, patch);
    }
    const fresh = await getMe();
    if (!fresh) throw new ApiError("unauthorized");
    return hostFromMe(fresh);
  },

  async setPayoutCard(cardNumber) {
    const me = await request<MeDto>("/me/host-profile/card", { method: "POST", body: { cardNumber } });
    return hostFromMe(me);
  },

  async submitForReview() {
    const me = await request<MeDto>("/me/host-profile/submit", { method: "POST" });
    return hostFromMe(me);
  },

  async uploadPhoto(dataUrl) {
    const form = new FormData();
    form.append("photo", await dataUrlToFile(dataUrl));
    await request("/me/photo", { method: "POST", form });
  },

  // ------------------------------------------------------- notifications

  async listNotifications() {
    const { items } = await request<NotificationListDto>("/notifications").catch(() => ({ items: [], unread: 0 }));
    return items.slice(0, 30).map(
      (n): AppNotification => ({
        id: n.id,
        kind: NOTIFICATION_KIND[n.type] ?? "request_new",
        requestId: typeof n.payload.bookingId === "string" ? n.payload.bookingId : undefined,
        at: n.createdAt,
        read: n.readAt !== null,
      }),
    );
  },

  async markNotificationsRead() {
    await request("/notifications/read", { method: "POST" });
  },
};
