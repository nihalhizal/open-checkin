/** Core domain types. Pure TypeScript: no Angular, no RxJS. */

export type AirlineId = 'orvenna' | 'pikko';

/** ISO 4217 code, kept narrow on purpose for the demo. */
export type CurrencyCode = 'EUR' | 'TRY';

export interface Money {
  /** Amount in minor units (cents/kuruş) to avoid floating point errors. */
  readonly amountMinor: number;
  readonly currency: CurrencyCode;
}

export interface Airport {
  readonly code: string;
  readonly city: string;
  /** IANA time zone, used to show local departure times. */
  readonly timeZone: string;
}

export interface Flight {
  readonly number: string;
  readonly origin: Airport;
  readonly destination: Airport;
  /** ISO 8601 instant (UTC). */
  readonly departureUtc: string;
  readonly arrivalUtc: string;
}

export type PassengerType = 'adult' | 'child' | 'infant';

export interface TravelDocument {
  readonly number: string;
  /** ISO 3166-1 alpha-2 country code. */
  readonly nationality: string;
  /** ISO date (YYYY-MM-DD). */
  readonly expiryDate: string;
}

export interface Passenger {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly type: PassengerType;
  /** ISO date (YYYY-MM-DD). */
  readonly dateOfBirth: string;
  /** Missing until the passenger completes their details during check-in. */
  readonly document: TravelDocument | null;
  /** Adult responsible for an infant travelling on their lap. */
  readonly accompanyingAdultId?: string;
  /** True when the passenger already completed check-in (for example on another device). */
  readonly checkedIn: boolean;
}

export interface Booking {
  readonly reference: string;
  readonly airline: AirlineId;
  readonly flight: Flight;
  readonly passengers: readonly Passenger[];
}

export type SeatPosition = 'window' | 'middle' | 'aisle';

export interface Seat {
  /** Row number followed by column letter, for example "12C". */
  readonly id: string;
  readonly row: number;
  readonly column: string;
  readonly position: SeatPosition;
  readonly extraLegroom: boolean;
  readonly exitRow: boolean;
}

export interface CabinRow {
  readonly number: number;
  readonly exitRow: boolean;
  /** Rows over the wing; only used for drawing the fuselage. */
  readonly overWing: boolean;
  readonly seats: readonly Seat[];
}

export interface CabinLayout {
  /** Column letters from left to right, for example A–F. */
  readonly columns: readonly string[];
  /** Columns that have the aisle directly after them, for example ["C"]. */
  readonly aisleAfter: readonly string[];
  readonly rows: readonly CabinRow[];
}

export interface SeatMap {
  readonly flightNumber: string;
  readonly cabin: CabinLayout;
  readonly occupiedSeatIds: readonly string[];
}

/** A seat reserved for a passenger for a short time until check-in is confirmed. */
export interface SeatHold {
  readonly seatId: string;
  readonly passengerId: string;
  /** ISO 8601 instant (UTC) when the server releases the seat again. */
  readonly expiresAtUtc: string;
}

/** Issued once check-in is confirmed; one per passenger with a seat. */
export interface BoardingPass {
  readonly passengerId: string;
  readonly seatId: string;
  /** True when the airline chose the seat (free random seat). */
  readonly seatAssigned: boolean;
  /** Order of check-in on this flight, printed on the pass. */
  readonly sequence: number;
  readonly boardingGroup: number;
  readonly gate: string;
  /** ISO 8601 instant (UTC). */
  readonly boardingUtc: string;
  /** Infant on this passenger's lap, if any. */
  readonly infantId?: string;
}
