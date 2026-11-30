import { describe, expect, it } from 'vitest';
import { calcPrice, PricingError } from './pricing.js';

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
        expect(price.totalCents).toBe(Math.round(usd * 100));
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
    expect(calcPrice({ durationHours: 2, adults: 1, children: 1 }).totalCents).toBe(4500);
  });

  it('costs the same in every month', () => {
    // There is no seasonal adjustment: the table is the price all year round.
    expect(calcPrice({ durationHours: 2, adults: 2 }).totalCents).toBe(4500);
    expect('seasonPct' in calcPrice({ durationHours: 2, adults: 2 })).toBe(false);
  });

  it('always splits the price without losing a cent', () => {
    for (const durationHours of [2, 3, 4, 5, 6]) {
      for (let adults = 1; adults <= 4; adults++) {
        const p = calcPrice({ durationHours, adults, children: 2 });
        expect(p.hostShareCents + p.platformFeeCents).toBe(p.totalCents);
      }
    }
  });

  it('counts children towards the limit of six, but not infants', () => {
    expect(() => calcPrice({ durationHours: 2, adults: 4, children: 3 })).toThrow(PricingError);
    expect(() => calcPrice({ durationHours: 2, adults: 4, children: 2, infants: 3 })).not.toThrow();
  });

  it('allows ten people in all, infants included', () => {
    expect(() => calcPrice({ durationHours: 2, adults: 4, children: 2, infants: 4 })).not.toThrow();
    expect(() => calcPrice({ durationHours: 2, adults: 4, children: 2, infants: 5 })).toThrow('TOO_MANY_PEOPLE');
    expect(() => calcPrice({ durationHours: 2, adults: 1, infants: 9 })).not.toThrow();
    expect(() => calcPrice({ durationHours: 2, adults: 1, infants: 10 })).toThrow('TOO_MANY_PEOPLE');
  });

  it('rejects bad input', () => {
    expect(() => calcPrice({ durationHours: 7, adults: 1 })).toThrow('INVALID_DURATION');
    expect(() => calcPrice({ durationHours: 2, adults: 0, children: 1 })).toThrow('NO_ADULTS');
    expect(() => calcPrice({ durationHours: 2, adults: 1.5 })).toThrow('INVALID_COUNT');
  });
});
