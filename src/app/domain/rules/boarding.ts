import { CabinLayout, Seat } from '../models';
import { allSeats } from './cabin';

/**
 * Simplified boarding rules for the demo:
 * - Boarding starts a fixed time before departure (40 minutes).
 * - Back rows board first: the cabin is split into three groups by row,
 *   group 1 is the rear third, group 3 the front third.
 * - A free random seat is never an exit row seat (those need a briefing and an
 *   age check), never a paid premium seat, and the lowest-numbered free seats are
 *   not preferred: any free standard seat is equally likely.
 */

export const BOARDING_MINUTES_BEFORE_DEPARTURE = 40;
export const BOARDING_GROUPS = 3;

export function boardingTimeUtc(departureUtc: string): string {
  const departure = Date.parse(departureUtc);
  if (Number.isNaN(departure)) {
    throw new Error(`Not an ISO instant: ${departureUtc}`);
  }
  return new Date(departure - BOARDING_MINUTES_BEFORE_DEPARTURE * 60_000).toISOString();
}

export function boardingGroup(cabin: CabinLayout, seatRow: number): number {
  const rows = cabin.rows.map((row) => row.number);
  const first = Math.min(...rows);
  const last = Math.max(...rows);
  const size = (last - first + 1) / BOARDING_GROUPS;
  const fromBack = Math.floor((last - seatRow) / size);
  return Math.min(BOARDING_GROUPS, fromBack + 1);
}

/** Free seats an airline may hand out for free: no exit rows, no extra legroom. */
export function randomSeatCandidates(
  cabin: CabinLayout,
  isFree: (seatId: string) => boolean,
): Seat[] {
  return allSeats(cabin).filter((seat) => !seat.exitRow && !seat.extraLegroom && isFree(seat.id));
}

/**
 * Picks one seat per passenger without repeating a seat. Returns null when there are
 * not enough free seats, so the caller can report it instead of double-booking.
 */
export function assignRandomSeats(
  candidates: readonly Seat[],
  count: number,
  random: () => number,
): Seat[] | null {
  if (count > candidates.length) {
    return null;
  }
  const pool = [...candidates];
  const picked: Seat[] = [];
  for (let i = 0; i < count; i++) {
    const index = Math.floor(random() * pool.length);
    picked.push(...pool.splice(index, 1));
  }
  return picked;
}

/**
 * Short code printed on the pass, e.g. "ORV9CF OV402 12C 041". A real pass carries an
 * IATA BCBP barcode; the demo prints a readable code instead.
 */
export function boardingCode(
  reference: string,
  flightNumber: string,
  seatId: string,
  sequence: number,
): string {
  return [
    reference,
    flightNumber.replace(/\s+/g, ''),
    seatId,
    String(sequence).padStart(3, '0'),
  ].join(' ');
}
