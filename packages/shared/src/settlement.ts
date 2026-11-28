import { FREE_CANCEL_BEFORE_MS } from './deadlines.js';
import { PLATFORM_FEE_PCT } from './pricing.js';

/** Every way a booking's money can end up being divided. */
export type SettlementKind =
  /** The tour took place. */
  | 'COMPLETED'
  /** Declined, expired, or cancelled by the guest before the host answered: the hold is released. */
  | 'NOT_CONFIRMED'
  | 'GUEST_CANCEL_EARLY'
  | 'GUEST_CANCEL_LATE'
  | 'GUEST_NO_SHOW'
  | 'HOST_CANCEL'
  | 'HOST_NO_SHOW';

export interface Settlement {
  refundCents: number;
  hostCents: number;
  platformCents: number;
}

/** Which rule applies when a guest cancels a confirmed booking. */
export function guestCancelKind(now: Date, tourStart: Date): 'GUEST_CANCEL_EARLY' | 'GUEST_CANCEL_LATE' {
  return tourStart.getTime() - now.getTime() >= FREE_CANCEL_BEFORE_MS
    ? 'GUEST_CANCEL_EARLY'
    : 'GUEST_CANCEL_LATE';
}

function split(cents: number): { hostCents: number; platformCents: number } {
  const platformCents = Math.round((cents * PLATFORM_FEE_PCT) / 100);
  return { hostCents: cents - platformCents, platformCents };
}

/**
 * Divides what the guest paid between guest, host and platform.
 * The three parts always add up to `totalCents`.
 */
export function calcSettlement(kind: SettlementKind, totalCents: number): Settlement {
  switch (kind) {
    case 'COMPLETED':
    case 'GUEST_NO_SHOW':
      return { refundCents: 0, ...split(totalCents) };
    case 'GUEST_CANCEL_LATE': {
      const refundCents = Math.round(totalCents / 2);
      return { refundCents, ...split(totalCents - refundCents) };
    }
    case 'NOT_CONFIRMED':
    case 'GUEST_CANCEL_EARLY':
    case 'HOST_CANCEL':
    case 'HOST_NO_SHOW':
      return { refundCents: totalCents, hostCents: 0, platformCents: 0 };
  }
}
