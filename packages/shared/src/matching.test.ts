import { describe, expect, it } from 'vitest';
import { meetsNeeds, rankApplicants, type RankableHost } from './matching.js';

const host = (id: string, over: Partial<RankableHost> = {}) => ({
  id,
  createdAt: '2027-06-10T07:00:00.000Z',
  host: {
    languages: [{ code: 'uz' }, { code: 'en' }],
    gender: 'MALE' as const,
    ratingAvg: 4.5,
    ratingCount: 10,
    avgResponseMinutes: 10,
    ...over,
  },
});

const order = (list: { id: string }[]) => list.map((a) => a.id);

describe('rankApplicants', () => {
  it('puts hosts who meet the explicit needs first, even with a lower rating', () => {
    const ranked = rankApplicants(
      [host('star', { ratingAvg: 5, gender: 'MALE' }), host('match', { ratingAvg: 4, gender: 'FEMALE' })],
      { language: 'en', hostGender: 'FEMALE' },
    );
    expect(order(ranked)).toEqual(['match', 'star']);
    expect(ranked.map((a) => a.matchesNeeds)).toEqual([true, false]);
  });

  it('is the rating order when the guest asked for nothing in particular', () => {
    const ranked = rankApplicants(
      [host('b', { ratingAvg: 4.6 }), host('a', { ratingAvg: 4.9 }), host('c', { ratingAvg: 3 })],
      { language: null, hostGender: null },
    );
    expect(order(ranked)).toEqual(['a', 'b', 'c']);
  });

  it('breaks rating ties by reviews, then by response speed', () => {
    const ranked = rankApplicants(
      [
        host('slow', { ratingCount: 20, avgResponseMinutes: 90 }),
        host('new', { ratingCount: 2, avgResponseMinutes: 1 }),
        host('fast', { ratingCount: 20, avgResponseMinutes: 5 }),
        host('unknown', { ratingCount: 20, avgResponseMinutes: null }),
      ],
      { language: 'uz', hostGender: null },
    );
    expect(order(ranked)).toEqual(['fast', 'slow', 'unknown', 'new']);
  });

  it('checks the language the guest needs', () => {
    expect(meetsNeeds(host('x').host, { language: 'de', hostGender: null })).toBe(false);
    expect(meetsNeeds(host('x').host, { language: 'en', hostGender: 'MALE' })).toBe(true);
  });
});
