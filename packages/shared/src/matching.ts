import type { Gender } from './constants.js';

/** What a guest asked for in an open request that a host either has or has not. */
export interface ApplicantNeeds {
  language: string | null;
  hostGender: Gender | null;
}

export interface RankableHost {
  languages: { code: string }[];
  gender: Gender;
  ratingAvg: number;
  ratingCount: number;
  avgResponseMinutes: number | null;
}

/** Whether the host speaks the language the guest needs and is of the gender they asked for. */
export function meetsNeeds(host: RankableHost, needs: ApplicantNeeds): boolean {
  if (needs.language && !host.languages.some((l) => l.code === needs.language)) return false;
  if (needs.hostGender && host.gender !== needs.hostGender) return false;
  return true;
}

/**
 * Orders the hosts who applied to an open request: those who meet the guest's
 * explicit needs first, then by rating, number of reviews and response speed.
 * With no needs given it is simply the rating order.
 */
export function rankApplicants<T extends { host: RankableHost; createdAt: Date | string }>(
  applications: T[],
  needs: ApplicantNeeds,
): (T & { matchesNeeds: boolean })[] {
  const slow = Number.MAX_SAFE_INTEGER;
  return applications
    .map((a) => ({ ...a, matchesNeeds: meetsNeeds(a.host, needs) }))
    .sort(
      (a, b) =>
        Number(b.matchesNeeds) - Number(a.matchesNeeds) ||
        b.host.ratingAvg - a.host.ratingAvg ||
        b.host.ratingCount - a.host.ratingCount ||
        (a.host.avgResponseMinutes ?? slow) - (b.host.avgResponseMinutes ?? slow) ||
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
}
