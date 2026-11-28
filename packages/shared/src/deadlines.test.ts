import { describe, expect, it } from 'vitest';
import { HOUR_MS, MINUTE_MS } from './constants.js';
import { addDaytime, calcRespondBy, TooLateToBookError } from './deadlines.js';

const at = (local: string) => new Date(`${local}+05:00`);
const plus = (d: Date, ms: number) => new Date(d.getTime() + ms);

describe('calcRespondBy', () => {
  const now = at('2027-06-10T12:00:00');

  it('refuses tours that start in under an hour', () => {
    expect(() => calcRespondBy(now, plus(now, 59 * MINUTE_MS))).toThrow(TooLateToBookError);
    expect(() => calcRespondBy(now, plus(now, HOUR_MS))).not.toThrow();
  });

  it('gives 15 minutes for a tour in 1-3 hours, to active hosts only', () => {
    const w = calcRespondBy(now, plus(now, 2 * HOUR_MS));
    expect(w.respondBy).toEqual(plus(now, 15 * MINUTE_MS));
    expect(w.activeNowOnly).toBe(true);
  });

  it('gives 1 hour for a tour in 3-24 hours, to every host', () => {
    const w = calcRespondBy(now, plus(now, 3 * HOUR_MS));
    expect(w.respondBy).toEqual(plus(now, HOUR_MS));
    expect(w.activeNowOnly).toBe(false);
    expect(calcRespondBy(now, plus(now, 23 * HOUR_MS)).windowMs).toBe(HOUR_MS);
  });

  it('gives 3 hours for a tour in 1-3 days', () => {
    expect(calcRespondBy(now, plus(now, 24 * HOUR_MS)).respondBy).toEqual(plus(now, 3 * HOUR_MS));
    expect(calcRespondBy(now, plus(now, 72 * HOUR_MS)).windowMs).toBe(3 * HOUR_MS);
  });

  it('gives 12 daytime hours for a tour more than 3 days away', () => {
    // 12:00 + 11 h = 23:00, night pause, the last hour runs 08:00-09:00
    const w = calcRespondBy(now, plus(now, 100 * HOUR_MS));
    expect(w.windowMs).toBe(12 * HOUR_MS);
    expect(w.respondBy).toEqual(at('2027-06-11T09:00:00'));
  });

  it('starts a night-time request at 08:00', () => {
    const night = at('2027-06-10T02:30:00');
    expect(calcRespondBy(night, plus(night, 200 * HOUR_MS)).respondBy).toEqual(at('2027-06-10T20:00:00'));
  });

  it('never gives more than half of the time left', () => {
    for (const leadHours of [1, 1.5, 2.9, 3, 10, 24, 50, 72, 73, 100, 500]) {
      for (const start of ['2027-06-10T07:00:00', '2027-06-10T12:00:00', '2027-06-10T22:59:00']) {
        const from = at(start);
        const lead = leadHours * HOUR_MS;
        const { respondBy } = calcRespondBy(from, plus(from, lead));
        expect(respondBy.getTime() - from.getTime()).toBeLessThanOrEqual(lead / 2);
        expect(respondBy.getTime()).toBeGreaterThan(from.getTime());
      }
    }
  });

  it('keeps the night pause when the result still fits under half of the time left', () => {
    // Sent at 22:59, tour in 73 h: one minute today, then 11 h 59 min from 08:00.
    const from = at('2027-06-10T22:59:00');
    expect(calcRespondBy(from, plus(from, 73 * HOUR_MS)).respondBy).toEqual(at('2027-06-11T19:59:00'));
  });
});

describe('addDaytime', () => {
  it('skips several nights', () => {
    // 15 h/day: 30 h = two full days
    expect(addDaytime(at('2027-06-10T08:00:00'), 30 * HOUR_MS)).toEqual(at('2027-06-11T23:00:00'));
    expect(addDaytime(at('2027-06-10T08:00:00'), 31 * HOUR_MS)).toEqual(at('2027-06-12T09:00:00'));
  });

  it('treats 23:00 as night already', () => {
    expect(addDaytime(at('2027-06-10T23:00:00'), HOUR_MS)).toEqual(at('2027-06-11T09:00:00'));
  });
});
