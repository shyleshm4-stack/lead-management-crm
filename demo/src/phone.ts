/**
 * Phone normalisation.
 *
 * The same person arrives as "+91 98…", "098…", "98… " or with dashes depending on the channel. Duplicate detection
 * only works if every channel is reduced to one comparable key. This demo keeps the last ten digits, which is the
 * pattern used for national mobile numbers; a production system would use a full E.164 library for other countries.
 */
export function phoneKey(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10) return null;
  return digits.slice(-10);
}

/** Show only the last two digits, e.g. "••••••••47". Used when a role may not see full numbers. */
export function maskPhone(key: string): string {
  return '•'.repeat(Math.max(0, key.length - 2)) + key.slice(-2);
}
