export const CONTACT_MASK = '•••';

const PATTERNS: RegExp[] = [
  // links and messenger shortcuts
  /\b(?:https?:\/\/|www\.)\S+/gi,
  /\b(?:t\.me|wa\.me|telegram\.me|instagram\.com|facebook\.com|fb\.com)\/\S*/gi,
  // e-mail
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  // @handles
  /(?<![\w@])@[A-Za-z0-9_.]{3,}/g,
  // phone numbers: 7 or more digits, optionally split by spaces, dashes, dots or brackets
  /\+?\d(?:[\s().-]*\d){6,}/g,
];

/**
 * Hides phone numbers, links, e-mails and handles in a chat message.
 * Until a booking is confirmed the two sides may only talk inside the platform.
 */
export function maskContacts(text: string): string {
  return PATTERNS.reduce((masked, pattern) => masked.replace(pattern, CONTACT_MASK), text);
}

export function containsContacts(text: string): boolean {
  return maskContacts(text) !== text;
}
