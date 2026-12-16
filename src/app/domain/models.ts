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
