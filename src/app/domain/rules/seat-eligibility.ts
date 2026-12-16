import { Passenger, Seat } from '../models';

/**
 * Simplified seat eligibility rules, checked in this order (first match wins):
 *  1. Infants travel on an adult's lap and never get a seat of their own.
 *  2. Exit rows need passengers who are at least EXIT_ROW_MINIMUM_AGE years old on the
 *     departure date (UTC), whatever their passenger type says.
 *  3. An adult travelling with an infant cannot sit in an exit row.
 * Seat availability (taken, held by someone else) is a separate concern.
 */

export const EXIT_ROW_MINIMUM_AGE = 16;

export type IneligibleReason = 'infant-has-no-seat' | 'exit-row-age' | 'exit-row-with-infant';

export type SeatEligibility =
  { readonly eligible: true } | { readonly eligible: false; readonly reason: IneligibleReason };

export interface EligibilityInput {
  readonly passenger: Passenger;
  readonly seat: Seat;
  /** ISO 8601 instant of departure; its UTC calendar date counts. */
  readonly departureUtc: string;
  /** True when an infant from the booking sits on this passenger's lap. */
  readonly travelsWithInfant: boolean;
}

const ELIGIBLE: SeatEligibility = { eligible: true };

/**
 * Age in whole years on a given day. Works on calendar dates only (no time zones, no
 * Date objects), so the result never depends on the machine running it.
 * Someone born on 29 February has their birthday on 1 March in other years.
 * @param dateOfBirth ISO date, YYYY-MM-DD
 * @param onDate ISO date or ISO instant; only the first 10 characters (the UTC date) count
 */
export function ageOnDate(dateOfBirth: string, onDate: string): number {
  const birth = parseIsoDate(dateOfBirth);
  const day = parseIsoDate(onDate.slice(0, 10));

  const leapDayInCommonYear = birth.month === 2 && birth.day === 29 && !isLeapYear(day.year);
  const birthday = leapDayInCommonYear ? { month: 3, day: 1 } : birth;
  const hadBirthdayThisYear =
    day.month > birthday.month || (day.month === birthday.month && day.day >= birthday.day);

  return day.year - birth.year - (hadBirthdayThisYear ? 0 : 1);
}

export function checkSeatEligibility(input: EligibilityInput): SeatEligibility {
  const { passenger, seat, departureUtc, travelsWithInfant } = input;

  if (passenger.type === 'infant') {
    return { eligible: false, reason: 'infant-has-no-seat' };
  }
  if (!seat.exitRow) {
    return ELIGIBLE;
  }
  if (ageOnDate(passenger.dateOfBirth, departureUtc) < EXIT_ROW_MINIMUM_AGE) {
    return { eligible: false, reason: 'exit-row-age' };
  }
  if (travelsWithInfant) {
    return { eligible: false, reason: 'exit-row-with-infant' };
  }
  return ELIGIBLE;
}

interface CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

function parseIsoDate(value: string): CalendarDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new Error(`Expected an ISO date (YYYY-MM-DD), got "${value}"`);
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
