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

export interface SettlementInput {
  tourCents: number;
  extrasCents: number;
}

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

function split(tourCents: number): { hostCents: number; platformCents: number } {
  const platformCents = Math.round((tourCents * PLATFORM_FEE_PCT) / 100);
  return { hostCents: tourCents - platformCents, platformCents };
}

/**
 * Divides what the guest paid between guest, host and platform.
 * The three parts always add up to `tourCents + extrasCents`.
 *
 * "All inclusive" extras are money the host spends during the tour, so they go
 * to the host only when the tour takes place and back to the guest otherwise.
 */
export function calcSettlement(kind: SettlementKind, { tourCents, extrasCents }: SettlementInput): Settlement {
  switch (kind) {
    case 'COMPLETED': {
      const { hostCents, platformCents } = split(tourCents);
      return { refundCents: 0, hostCents: hostCents + extrasCents, platformCents };
    }
    case 'GUEST_CANCEL_LATE': {
      const refundedTour = Math.round(tourCents / 2);
      const { hostCents, platformCents } = split(tourCents - refundedTour);
      return { refundCents: refundedTour + extrasCents, hostCents, platformCents };
    }
    case 'GUEST_NO_SHOW': {
      const { hostCents, platformCents } = split(tourCents);
      return { refundCents: extrasCents, hostCents, platformCents };
    }
    case 'NOT_CONFIRMED':
    case 'GUEST_CANCEL_EARLY':
    case 'HOST_CANCEL':
    case 'HOST_NO_SHOW':
      return { refundCents: tourCents + extrasCents, hostCents: 0, platformCents: 0 };
  }
}
