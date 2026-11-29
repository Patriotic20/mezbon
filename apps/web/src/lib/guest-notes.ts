/**
 * Real notes from travelers, shown on the homepage as a "guestbook".
 * The section stays hidden while this list is empty: add only genuine,
 * permitted quotes (keep each to about three lines).
 */
export interface GuestNote {
  id: string;
  quote: string;
  name: string;
  /** Where the traveler is from, e.g. "Lyon, France". */
  from: string;
  /** City of the walk, as in UZ_CITIES. */
  city: string;
}

export const GUEST_NOTES: GuestNote[] = [];
