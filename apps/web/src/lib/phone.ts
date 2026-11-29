/** Phone numbers are Uzbek: +998 and nine digits, written as +998 (66) 147 25 36. */
export const PHONE_PREFIX = "+998";
export const PHONE_DIGITS = 9;
export const PHONE_EXAMPLE = "+998 (90) 123 45 67";
/** What a complete number looks like on screen; used as the field's `pattern`. */
export const PHONE_PATTERN = "\\+998 \\([0-9]{2}\\) [0-9]{3} [0-9]{2} [0-9]{2}";

/** "661472536" or a shorter beginning of it becomes "+998 (66) 147 25 36" as far as it goes. */
export function maskPhone(local: string): string {
  if (!local) return "";
  let out = `${PHONE_PREFIX} (${local.slice(0, 2)}`;
  if (local.length > 2) out += `) ${local.slice(2, 5)}`;
  if (local.length > 5) out += ` ${local.slice(5, 7)}`;
  if (local.length > 7) out += ` ${local.slice(7, 9)}`;
  return out;
}

/** The nine digits after +998 in whatever was typed or pasted; `null` when the edit should be ignored. */
export function localDigits(typed: string): string | null {
  const text = typed.trim();
  const digits = text.replace(/\D/g, "");
  if (text.startsWith(PHONE_PREFIX)) return digits.slice(3, 3 + PHONE_DIGITS);
  // The caret was moved into "+998" and part of it deleted: there is no number to read from that.
  if (text.startsWith("+")) return digits ? null : "";
  // Pasted without the plus: "998661472536" or just "661472536".
  if (digits.length > PHONE_DIGITS && digits.startsWith("998")) return digits.slice(3, 3 + PHONE_DIGITS);
  return digits.slice(0, PHONE_DIGITS);
}

/** A stored number for display. Anything that is not +998 and nine digits is shown as it is. */
export function formatPhone(stored: string | null | undefined): string {
  if (!stored) return "";
  const match = /^\+998(\d{9})$/.exec(stored.replace(/[\s()-]/g, ""));
  return match ? maskPhone(match[1]!) : stored;
}
