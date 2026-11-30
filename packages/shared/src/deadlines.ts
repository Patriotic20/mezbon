import { DAY_MS, HOUR_MS, MINUTE_MS, TASHKENT_OFFSET_MS } from './constants.js';

/** A tour can be requested no later than this before it starts. */
export const MIN_LEAD_MS = HOUR_MS;

/** The 12-hour response window does not run at night, Tashkent time. */
export const NIGHT_START_HOUR = 23;
export const NIGHT_END_HOUR = 8;

/** How long "active now" stays on after a host switches it on. */
export const ACTIVE_NOW_TTL_MS = 3 * HOUR_MS;

/** A guest cancelling later than this before the start gets only half back. */
export const FREE_CANCEL_BEFORE_MS = 24 * HOUR_MS;
/** A host may report a no-show once they have waited this long at the meeting point. */
export const NO_SHOW_WAIT_MS = 30 * MINUTE_MS;
/** After the tour ends the guest has this long to confirm or complain; then it completes by itself. */
export const AUTO_COMPLETE_AFTER_MS = 24 * HOUR_MS;
/** A guest has to choose among the hosts who applied to an open request this long before the tour. */
export const APPROVE_BEFORE_START_MS = HOUR_MS;
/** A guest may have this many unanswered or confirmed requests for one calendar date. */
export const MAX_ACTIVE_REQUESTS_PER_DATE = 3;

export class TooLateToBookError extends Error {
  constructor() {
    super('TOO_LATE_TO_BOOK');
    this.name = 'TooLateToBookError';
  }
}

export interface ResponseWindow {
  /** The host must answer before this instant. */
  respondBy: Date;
  /** Nominal length of the window, before the night pause and the half-lead cap. */
  windowMs: number;
  /** The request may only go to hosts who are "active now". */
  activeNowOnly: boolean;
}

/** Nominal response window for a tour that starts `leadMs` from now. */
export function responseWindowMs(leadMs: number): number {
  if (leadMs < 3 * HOUR_MS) return 15 * MINUTE_MS;
  if (leadMs < DAY_MS) return HOUR_MS;
  if (leadMs <= 3 * DAY_MS) return 3 * HOUR_MS;
  return 12 * HOUR_MS;
}

/** Tours starting in under 3 hours are only offered to hosts who are "active now". */
export function requiresActiveNow(leadMs: number): boolean {
  return leadMs < 3 * HOUR_MS;
}

/** Adds `durationMs` of daytime (08:00-23:00 Tashkent) to `start`, skipping the nights. */
export function addDaytime(start: Date, durationMs: number): Date {
  // Work on a clock shifted to Tashkent, so UTC day boundaries are local midnights.
  let t = start.getTime() + TASHKENT_OFFSET_MS;
  let remaining = durationMs;
  for (;;) {
    const midnight = Math.floor(t / DAY_MS) * DAY_MS;
    const open = midnight + NIGHT_END_HOUR * HOUR_MS;
    const close = midnight + NIGHT_START_HOUR * HOUR_MS;
    if (t < open) t = open;
    if (t >= close) {
      t = midnight + DAY_MS + NIGHT_END_HOUR * HOUR_MS;
      continue;
    }
    const available = close - t;
    if (remaining <= available) return new Date(t + remaining - TASHKENT_OFFSET_MS);
    remaining -= available;
    t = midnight + DAY_MS + NIGHT_END_HOUR * HOUR_MS;
  }
}

/**
 * When the host has to answer a request sent at `now` for a tour starting at `tourStart`.
 * The window never exceeds half of the time left before the tour.
 */
export function calcRespondBy(now: Date, tourStart: Date): ResponseWindow {
  const leadMs = tourStart.getTime() - now.getTime();
  if (leadMs < MIN_LEAD_MS) throw new TooLateToBookError();

  const windowMs = responseWindowMs(leadMs);
  const nominal =
    windowMs === 12 * HOUR_MS ? addDaytime(now, windowMs) : new Date(now.getTime() + windowMs);
  const cap = new Date(now.getTime() + Math.floor(leadMs / 2));

  return {
    respondBy: nominal.getTime() <= cap.getTime() ? nominal : cap,
    windowMs,
    activeNowOnly: requiresActiveNow(leadMs),
  };
}
