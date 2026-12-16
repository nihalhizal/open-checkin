/**
 * Simplified travel document rules. Real rules depend on nationality and destination
 * (for example six months of validity); this demo only checks the basics.
 */

/** 6 to 9 letters or digits, the common shape of passport numbers. */
export const DOCUMENT_NUMBER_PATTERN = /^[A-Z0-9]{6,9}$/;

export function normalizeDocumentNumber(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase();
}

/**
 * A document must still be valid on the day of departure (UTC date).
 * @param expiryDate ISO date, YYYY-MM-DD
 * @param departureUtc ISO instant of departure
 */
export function isValidOnDeparture(expiryDate: string, departureUtc: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
    return false;
  }
  return expiryDate >= departureUtc.slice(0, 10);
}
