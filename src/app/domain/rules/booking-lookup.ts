/**
 * Simplified rules for matching a booking lookup request.
 * Real systems also handle name order, titles and transliteration tables; this demo does not.
 */

/** Booking references are six characters, letters and digits only. */
export const BOOKING_REFERENCE_PATTERN = /^[A-Z0-9]{6}$/;

export function normalizeBookingReference(input: string): string {
  return input.trim().toUpperCase();
}

/**
 * Compares last names ignoring case, surrounding spaces and diacritics,
 * so "Yılmaz", "YILMAZ" and "yilmaz" all match.
 */
export function lastNamesMatch(a: string, b: string): boolean {
  return foldName(a) === foldName(b);
}

function foldName(name: string): string {
  return name
    .trim()
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase();
}
