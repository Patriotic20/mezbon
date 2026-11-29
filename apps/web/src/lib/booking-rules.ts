import type { TourRequest } from "@/lib/api/types";
import { HOST_SHARE } from "./pricing";

/**
 * Booking rules from the spec ("Bron qoidalari", "Bekor qilish").
 * All wall-clock times are Asia/Tashkent (UTC+5, no DST).
 */
export const TZ_OFFSET_MIN = 5 * 60;
export const MIN_LEAD_MINUTES = 60;
export const MAX_ACTIVE_REQUESTS_PER_DATE = 3;
export const PAYOUT_DELAY_HOURS = 24;
export const GUEST_NO_SHOW_WAIT_MIN = 30;
export const QUIET_START_HOUR = 23;
export const QUIET_END_HOUR = 8;

const MIN = 60_000;
const HOUR = 60 * MIN;

/** Tour start as an absolute instant. */
export function tourStart(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+05:00`);
}

export function tourEnd(date: string, time: string, durationHours: number): Date {
  return new Date(tourStart(date, time).getTime() + durationHours * HOUR);
}

/** Tashkent wall-clock hour (0–23) of an instant. */
function tashkentHour(ms: number): number {
  return new Date(ms + TZ_OFFSET_MIN * MIN).getUTCHours();
}

/** Advance `minutes` of running time from `fromMs`, with the clock stopped 23:00–08:00. */
function addMinutesSkippingQuietHours(fromMs: number, minutes: number): number {
  let t = fromMs;
  let left = minutes;
  while (left > 0) {
    const h = tashkentHour(t);
    if (h >= QUIET_START_HOUR || h < QUIET_END_HOUR) {
      t += MIN;
      continue;
    }
    t += MIN;
    left -= 1;
  }
  return t;
}

export interface ResponseWindow {
  /** Nominal window from the table: 15, 60, 180 or 720 minutes. */
  windowMinutes: number;
  /** Only hosts marked "Hozir faolman" receive the request (1–3 h lead). */
  onlyActiveHosts: boolean;
  /** The host must answer by this instant. */
  deadline: Date;
  /** Lead time from now to tour start, in minutes. */
  leadMinutes: number;
}

export type LeadTimeError = "too_soon" | "in_past";

/**
 * Host response deadline:
 *   1–3 h before → 15 min, only active hosts
 *   3–24 h → 1 h; 1–3 days → 3 h; over 3 days → 12 h
 * Never more than half the remaining lead time. The 12 h window pauses 23:00–08:00.
 */
export function responseWindow(now: Date, start: Date): ResponseWindow | LeadTimeError {
  const leadMinutes = Math.floor((start.getTime() - now.getTime()) / MIN);
  if (leadMinutes <= 0) return "in_past";
  if (leadMinutes < MIN_LEAD_MINUTES) return "too_soon";

  let windowMinutes: number;
  let onlyActiveHosts = false;
  if (leadMinutes < 3 * 60) {
    windowMinutes = 15;
    onlyActiveHosts = true;
  } else if (leadMinutes < 24 * 60) windowMinutes = 60;
  else if (leadMinutes < 72 * 60) windowMinutes = 180;
  else windowMinutes = 720;

  const cap = now.getTime() + (leadMinutes / 2) * MIN;
  let deadlineMs =
    windowMinutes === 720
      ? addMinutesSkippingQuietHours(now.getTime(), windowMinutes)
      : now.getTime() + windowMinutes * MIN;
  deadlineMs = Math.min(deadlineMs, cap);

  return { windowMinutes, onlyActiveHosts, deadline: new Date(deadlineMs), leadMinutes };
}

const ACTIVE: TourRequest["status"][] = ["pending"];

/** A guest may have at most 3 pending requests for the same date. */
export function canSendAnotherRequest(guestRequests: TourRequest[], date: string): boolean {
  return (
    guestRequests.filter((r) => r.date === date && ACTIVE.includes(r.status)).length <
    MAX_ACTIVE_REQUESTS_PER_DATE
  );
}

export type CancellationCase =
  | "guest_early" // more than 24 h before
  | "guest_late" // within 24 h
  | "guest_no_show"
  | "host_cancel"
  | "host_reject";

export interface CancellationOutcome {
  case: CancellationCase;
  refundUsd: number;
  hostUsd: number;
  /** Host rating goes down. */
  hostPenalty: boolean;
}

/** Money split for a cancellation (spec table "Bekor qilish va xarajatlar"). */
export function cancellationOutcome(
  req: Pick<TourRequest, "date" | "startTime" | "price">,
  c: CancellationCase
): CancellationOutcome {
  const total = req.price.tourUsd;
  const round = (n: number) => Math.round(n * 100) / 100;
  switch (c) {
    case "guest_early":
      return { case: c, refundUsd: round(total), hostUsd: 0, hostPenalty: false };
    case "guest_late":
      return {
        case: c,
        refundUsd: round(total * 0.5),
        hostUsd: round(total * 0.5 * HOST_SHARE),
        hostPenalty: false,
      };
    case "guest_no_show":
      return { case: c, refundUsd: 0, hostUsd: round(total * HOST_SHARE), hostPenalty: false };
    case "host_cancel":
      return { case: c, refundUsd: round(total), hostUsd: 0, hostPenalty: true };
    case "host_reject":
      return { case: c, refundUsd: round(total), hostUsd: 0, hostPenalty: false };
  }
}

/** Which guest-cancellation case applies right now. */
export function guestCancellationCase(
  req: Pick<TourRequest, "date" | "startTime">,
  now: Date
): "guest_early" | "guest_late" {
  const start = tourStart(req.date, req.startTime).getTime();
  return start - now.getTime() > 24 * HOUR ? "guest_early" : "guest_late";
}

/** Payout to host happens 24 h after the tour ends unless the guest confirms earlier. */
export function payoutAt(req: Pick<TourRequest, "date" | "startTime" | "durationHours">): Date {
  return new Date(tourEnd(req.date, req.startTime, req.durationHours).getTime() + PAYOUT_DELAY_HOURS * HOUR);
}

export function ageFromBirthYear(birthYear: number, now = new Date()): number {
  return now.getFullYear() - birthYear;
}

/** Remaining ms until an ISO instant, never negative. */
export function msUntil(iso: string, now = Date.now()): number {
  return Math.max(0, new Date(iso).getTime() - now);
}

/* ---------- Applications: hosts apply to a guest's open request ---------- */

export interface RankableApplication {
  host: {
    gender: "male" | "female";
    languages: { code: string }[];
    rating: number;
    reviewsCount: number;
    responseMinutes: number;
  };
}

/** Does the host meet what the guest explicitly asked for (language, gender)? */
export function meetsRequirements(
  app: RankableApplication,
  req: { language?: string; hostGender?: "male" | "female" }
): boolean {
  const lang = !req.language || app.host.languages.some((l) => l.code === req.language);
  const gender = !req.hostGender || app.host.gender === req.hostGender;
  return lang && gender;
}

/**
 * Order applicants for the guest. Hosts meeting the guest's explicit
 * requirements come first; within that, by rating, then number of reviews,
 * then response speed. With no requirements this is a plain rating top.
 */
export function rankApplications<T extends RankableApplication>(
  apps: T[],
  req: { language?: string; hostGender?: "male" | "female" }
): (T & { matches: boolean; rank: number })[] {
  return apps
    .map((a) => ({ ...a, matches: meetsRequirements(a, req) }))
    .sort(
      (a, b) =>
        Number(b.matches) - Number(a.matches) ||
        b.host.rating - a.host.rating ||
        b.host.reviewsCount - a.host.reviewsCount ||
        a.host.responseMinutes - b.host.responseMinutes
    )
    .map((a, i) => ({ ...a, rank: i + 1 }));
}
