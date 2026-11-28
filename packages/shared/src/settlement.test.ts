import { describe, expect, it } from 'vitest';
import { HOUR_MS } from './constants.js';
import { maskContacts } from './contacts.js';
import { calcSettlement, guestCancelKind, type SettlementKind } from './settlement.js';

const PAID = 8400;

describe('calcSettlement', () => {
  it('pays the host 70% after a completed tour', () => {
    expect(calcSettlement('COMPLETED', PAID)).toEqual({ refundCents: 0, hostCents: 5880, platformCents: 2520 });
  });

  it('refunds everything when the guest cancels 24 hours ahead', () => {
    expect(calcSettlement('GUEST_CANCEL_EARLY', PAID)).toEqual({ refundCents: 8400, hostCents: 0, platformCents: 0 });
  });

  it('refunds half on a late cancellation and gives the host 70% of the rest', () => {
    expect(calcSettlement('GUEST_CANCEL_LATE', PAID)).toEqual({ refundCents: 4200, hostCents: 2940, platformCents: 1260 });
  });

  it('refunds nothing when the guest does not show up', () => {
    expect(calcSettlement('GUEST_NO_SHOW', PAID)).toEqual({ refundCents: 0, hostCents: 5880, platformCents: 2520 });
  });

  it('refunds everything when the host cancels, does not show up, declines or is too late', () => {
    for (const kind of ['HOST_CANCEL', 'HOST_NO_SHOW', 'NOT_CONFIRMED'] as const) {
      expect(calcSettlement(kind, PAID)).toEqual({ refundCents: 8400, hostCents: 0, platformCents: 0 });
    }
  });

  it('always accounts for every cent', () => {
    const kinds: SettlementKind[] = [
      'COMPLETED', 'NOT_CONFIRMED', 'GUEST_CANCEL_EARLY', 'GUEST_CANCEL_LATE', 'GUEST_NO_SHOW', 'HOST_CANCEL', 'HOST_NO_SHOW',
    ];
    for (const kind of kinds) {
      for (const totalCents of [3000, 3623, 7981, 17_679]) {
        const s = calcSettlement(kind, totalCents);
        expect(s.refundCents + s.hostCents + s.platformCents).toBe(totalCents);
      }
    }
  });
});

describe('guestCancelKind', () => {
  const start = new Date('2027-06-12T10:00:00+05:00');
  it('is free up to exactly 24 hours before the start', () => {
    expect(guestCancelKind(new Date(start.getTime() - 24 * HOUR_MS), start)).toBe('GUEST_CANCEL_EARLY');
    expect(guestCancelKind(new Date(start.getTime() - 24 * HOUR_MS + 1), start)).toBe('GUEST_CANCEL_LATE');
  });
});

describe('maskContacts', () => {
  it('hides phones, links, e-mails and handles', () => {
    expect(maskContacts('call +998 90 123-45-67 please')).toBe('call ••• please');
    expect(maskContacts('my tg is @bek_guide')).toBe('my tg is •••');
    expect(maskContacts('write to me at guide@example.com')).toBe('write to me at •••');
    expect(maskContacts('see https://t.me/bek or t.me/bek')).toBe('see ••• or •••');
  });

  it('leaves ordinary text alone', () => {
    const text = 'Meet at 10:30 near Registan, 2 adults and 1 child, about 84$ in total.';
    expect(maskContacts(text)).toBe(text);
  });
});
