import type { Gender } from '@mezbon/shared';

export const PERSON_SELECT = {
  id: true,
  firstName: true,
  photoUrl: true,
  gender: true,
  birthYear: true,
} as const;

export interface PersonRow {
  id: string;
  firstName: string;
  photoUrl: string | null;
  gender: Gender;
  birthYear: number | null;
}

export interface PublicPerson {
  id: string;
  firstName: string;
  photoUrl: string | null;
  gender: Gender;
  age: number | null;
}

/** What anyone may see about a user. Surnames and contacts are never part of this. */
export function toPublicPerson(user: PersonRow, now: Date): PublicPerson {
  return {
    id: user.id,
    firstName: user.firstName,
    photoUrl: user.photoUrl,
    gender: user.gender,
    age: user.birthYear === null ? null : now.getUTCFullYear() - user.birthYear,
  };
}
