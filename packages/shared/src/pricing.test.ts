import { describe, expect, it } from 'vitest';
import { calcPrice, PricingError, seasonPctForDate } from './pricing.js';

/** The tariff table from the project description, in dollars. */
const TABLE: Record<number, number[]> = {
  2: [30, 45, 57, 66, 72, 78],
  3: [42, 63, 79.8, 92.4, 100.8, 109.2],
  4: [52, 78, 98.8, 114.4, 124.8, 135.2],
  5: [60, 90, 114, 132, 144, 156],
  6: [68, 102, 129.2, 149.6, 163.2, 176.8],
};

describe('calcPrice', () => {
  for (const [hours, row] of Object.entries(TABLE)) {
    row.forEach((usd, i) => {
      it(`${hours} h, ${i + 1} adult(s) = $${usd}`, () => {
        const price = calcPrice({ durationHours: Number(hours), adults: i + 1 });
        expect(price.tourCents).toBe(Math.round(usd * 100));
      });
    });
  }

  it('matches the worked example: 3 h, 2 adults, a child of 7 and an infant', () => {
    const price = calcPrice({ durationHours: 3, adults: 2, children: 1, infants: 1 });
    expect(price.totalCents).toBe(8400);
    expect(price.hostShareCents).toBe(5880);
    expect(price.platformFeeCents).toBe(2520);
    expect(price.totalUzs).toBe(1_008_000);
  });

  it('charges half the base price per child', () => {
    expect(calcPrice({ durationHours: 2, adults: 1, children: 1 }).tourCents).toBe(4500);
  });

  it('applies the season, then the host adjustment, to the base price', () => {
    const price = calcPrice({ durationHours: 2, adults: 2, seasonPct: 15, hostModifierPct: -30 });
    expect(price.adjustedBaseCents).toBe(2415); // 30.00 * 1.15 * 0.70
    expect(price.tourCents).toBe(3623); // 24.15 * 1.5, rounded
  });

  it('keeps "all inclusive" extras out of the commission', () => {
    const price = calcPrice({ durationHours: 2, adults: 1, extrasCents: 1000 });
    expect(price.totalCents).toBe(4000);
    expect(price.platformFeeCents).toBe(900);
    expect(price.hostPayoutCents).toBe(3100);
  });

  it('always splits the tour price without losing a cent', () => {
    for (let mod = -30; mod <= 30; mod++) {
      const p = calcPrice({ durationHours: 3, adults: 3, children: 1, seasonPct: 15, hostModifierPct: mod });
      expect(p.hostShareCents + p.platformFeeCents).toBe(p.tourCents);
    }
  });

  it('counts children towards the limit of six, but not infants', () => {
    expect(() => calcPrice({ durationHours: 2, adults: 4, children: 3 })).toThrow(PricingError);
    expect(() => calcPrice({ durationHours: 2, adults: 4, children: 2, infants: 3 })).not.toThrow();
  });

  it('rejects bad input', () => {
    expect(() => calcPrice({ durationHours: 7, adults: 1 })).toThrow('INVALID_DURATION');
    expect(() => calcPrice({ durationHours: 2, adults: 0, children: 1 })).toThrow('NO_ADULTS');
    expect(() => calcPrice({ durationHours: 2, adults: 1.5 })).toThrow('INVALID_COUNT');
    expect(() => calcPrice({ durationHours: 2, adults: 1, hostModifierPct: 31 })).toThrow('INVALID_MODIFIER');
  });
});

describe('seasonPctForDate', () => {
  it('follows the Tashkent calendar', () => {
    expect(seasonPctForDate(new Date('2027-04-10T09:00:00+05:00'))).toBe(15);
    expect(seasonPctForDate(new Date('2027-07-10T09:00:00+05:00'))).toBe(0);
    expect(seasonPctForDate(new Date('2027-10-10T09:00:00+05:00'))).toBe(15);
    expect(seasonPctForDate(new Date('2027-01-10T09:00:00+05:00'))).toBe(-15);
    // 1 March 02:00 in Tashkent is still 28 February in UTC
    expect(seasonPctForDate(new Date('2027-03-01T02:00:00+05:00'))).toBe(15);
  });
});
