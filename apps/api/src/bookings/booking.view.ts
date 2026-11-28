import { NO_SHOW_WAIT_MS } from '@mezbon/shared';
import { PERSON_SELECT, toPublicPerson } from '../common/person.js';
import type { Prisma } from '../generated/prisma/client.js';

export const BOOKING_INCLUDE = {
  guest: { select: { ...PERSON_SELECT, phone: true } },
  host: {
    select: {
      ...PERSON_SELECT,
      phone: true,
      hostProfile: { select: { city: true, instagram: true, telegram: true, whatsapp: true } },
    },
  },
  payout: { select: { status: true, amountCents: true, scheduledAt: true, sentAt: true } },
  review: { select: { rating: true, text: true, createdAt: true } },
} satisfies Prisma.BookingInclude;

export type BookingRow = Prisma.BookingGetPayload<{ include: typeof BOOKING_INCLUDE }>;

export type Side = 'guest' | 'host';
export type BookingAction =
  | 'accept'
  | 'decline'
  | 'cancel'
  | 'complete'
  | 'no-show'
  | 'complaint'
  | 'review'
  | 'chat';

/**
 * What the viewer may do with the booking right now. The single place the
 * state machine's permissions are written down: the service enforces it and
 * the web app renders buttons from it.
 */
export function actionsFor(b: BookingRow, side: Side, now: Date): BookingAction[] {
  const started = now >= b.startAt;
  switch (b.status) {
    case 'PENDING':
      if (side === 'guest') return ['cancel', 'chat'];
      return now < b.respondBy ? ['accept', 'decline', 'chat'] : ['chat'];
    case 'CONFIRMED':
      if (!started) return ['cancel', 'chat'];
      if (side === 'guest') return ['complete', 'complaint', 'chat'];
      return now.getTime() >= b.startAt.getTime() + NO_SHOW_WAIT_MS
        ? ['no-show', 'complaint', 'chat']
        : ['complaint', 'chat'];
    case 'NO_SHOW_GUEST':
      // The guest can object until the host's payout has gone out.
      return side === 'guest' && b.payout?.status === 'SCHEDULED' ? ['complaint'] : [];
    case 'DISPUTED':
      return ['chat'];
    case 'COMPLETED':
    case 'PAID_OUT':
      return side === 'guest' && !b.review ? ['review'] : [];
    default:
      return [];
  }
}

export function sideOf(b: { guestId: string; hostId: string }, userId: string): Side | null {
  if (b.guestId === userId) return 'guest';
  if (b.hostId === userId) return 'host';
  return null;
}

/** The booking as one of its two participants sees it. */
export function toBookingView(b: BookingRow, side: Side, now: Date) {
  // Phone numbers and social accounts open up only once the host has confirmed.
  const contactsOpen = b.confirmedAt !== null;
  const profile = b.host.hostProfile;

  return {
    id: b.id,
    side,
    status: b.status,
    actions: actionsFor(b, side, now),
    startAt: b.startAt,
    endAt: b.endAt,
    durationHours: b.durationHours,
    adults: b.adults,
    children: b.children,
    infants: b.infants,
    meetingPoint: b.meetingPoint,
    note: b.note,
    expenseMode: b.expenseMode,
    city: profile?.city ?? null,
    price: {
      tourCents: b.tourCents,
      extrasCents: b.extrasCents,
      totalCents: b.totalCents,
      totalUzs: b.totalUzs,
      uzsPerUsd: b.uzsPerUsd,
      // The split is the host's business; the guest just sees the total.
      ...(side === 'host' ? { hostShareCents: b.hostShareCents, platformFeeCents: b.platformFeeCents } : {}),
    },
    respondBy: b.respondBy,
    respondedAt: b.respondedAt,
    confirmedAt: b.confirmedAt,
    completedAt: b.completedAt,
    cancelledAt: b.cancelledAt,
    cancelReason: b.cancelReason,
    refundCents: b.refundCents,
    createdAt: b.createdAt,
    guest: {
      ...toPublicPerson(b.guest, now),
      contacts: contactsOpen ? { phone: b.guest.phone } : null,
    },
    host: {
      ...toPublicPerson(b.host, now),
      contacts: contactsOpen
        ? {
            phone: b.host.phone,
            instagram: profile?.instagram ?? null,
            telegram: profile?.telegram ?? null,
            whatsapp: profile?.whatsapp ?? null,
          }
        : null,
    },
    review: b.review,
    ...(side === 'host' ? { hostEarnedCents: b.hostEarnedCents, payout: b.payout } : {}),
  };
}

export type BookingView = ReturnType<typeof toBookingView>;
