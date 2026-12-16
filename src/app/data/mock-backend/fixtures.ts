import { AirlineId, Airport, Booking, CabinLayout } from '../../domain/models';
import { CabinSpec, allSeats } from '../../domain/rules/cabin';
import { seedFrom, seededRandom } from './random';

/**
 * Fictional demo bookings. Departure times are relative to "now" so the
 * check-in window is always open when the demo is opened.
 */

const IST: Airport = { code: 'IST', city: 'Istanbul', timeZone: 'Europe/Istanbul' };
const SAW: Airport = { code: 'SAW', city: 'Istanbul Sabiha Gökçen', timeZone: 'Europe/Istanbul' };
const AMS: Airport = { code: 'AMS', city: 'Amsterdam', timeZone: 'Europe/Amsterdam' };
const LHR: Airport = { code: 'LHR', city: 'London', timeZone: 'Europe/London' };
const BER: Airport = { code: 'BER', city: 'Berlin', timeZone: 'Europe/Berlin' };

const HOUR_MS = 60 * 60 * 1000;

function at(now: Date, hoursFromNow: number): string {
  const time = new Date(now.getTime() + hoursFromNow * HOUR_MS);
  time.setUTCMinutes(time.getUTCMinutes() < 30 ? 10 : 40, 0, 0);
  return time.toISOString();
}

/** A stable, made-up departure gate per flight. */
export function gateFor(flightNumber: string): string {
  const seed = seedFrom(flightNumber);
  return `${'ABC'[seed % 3]}${(seed % 24) + 1}`;
}

/** Booking references that make the mock API fail on purpose. */
export const DEMO_ERROR_REFERENCES = {
  serverError: 'ERR500',
} as const;

export function createBookings(now: Date): Booking[] {
  return [
    {
      reference: 'ORV7K2',
      airline: 'orvenna',
      flight: {
        number: 'OV 218',
        origin: IST,
        destination: AMS,
        departureUtc: at(now, 20),
        arrivalUtc: at(now, 23.5),
      },
      passengers: [
        {
          id: 'p1',
          firstName: 'Ayşe',
          lastName: 'Yılmaz',
          type: 'adult',
          dateOfBirth: '1988-04-12',
          document: { number: 'U12345678', nationality: 'TR', expiryDate: '2031-05-01' },
          checkedIn: false,
        },
        {
          id: 'p2',
          firstName: 'Can',
          lastName: 'Yılmaz',
          type: 'adult',
          dateOfBirth: '1986-09-30',
          document: null,
          checkedIn: false,
        },
      ],
    },
    {
      reference: 'ORV3IN',
      airline: 'orvenna',
      flight: {
        number: 'OV 1980',
        origin: IST,
        destination: LHR,
        departureUtc: at(now, 30),
        arrivalUtc: at(now, 34),
      },
      passengers: [
        {
          id: 'p1',
          firstName: 'Elif',
          lastName: 'Demir',
          type: 'adult',
          dateOfBirth: '1992-01-20',
          document: { number: 'U87654321', nationality: 'TR', expiryDate: '2030-11-15' },
          checkedIn: false,
        },
        {
          id: 'p2',
          firstName: 'Deniz',
          lastName: 'Demir',
          type: 'infant',
          dateOfBirth: '2026-02-03',
          document: null,
          accompanyingAdultId: 'p1',
          checkedIn: false,
        },
      ],
    },
    {
      reference: 'ORV9CF',
      airline: 'orvenna',
      flight: {
        number: 'OV 402',
        origin: AMS,
        destination: IST,
        departureUtc: at(now, 10),
        arrivalUtc: at(now, 13.5),
      },
      passengers: [
        {
          id: 'p1',
          firstName: 'Emre',
          lastName: 'Kaya',
          type: 'adult',
          dateOfBirth: '1979-07-07',
          document: { number: 'U55500011', nationality: 'TR', expiryDate: '2029-03-03' },
          checkedIn: false,
        },
      ],
    },
    {
      reference: 'PKK4LW',
      airline: 'pikko',
      flight: {
        number: 'PK 1402',
        origin: SAW,
        destination: BER,
        departureUtc: at(now, 18),
        arrivalUtc: at(now, 21),
      },
      passengers: [
        {
          id: 'p1',
          firstName: 'Mert',
          lastName: 'Aydın',
          type: 'adult',
          dateOfBirth: '1990-12-01',
          document: { number: 'U24681357', nationality: 'TR', expiryDate: '2032-08-20' },
          checkedIn: false,
        },
        {
          id: 'p2',
          firstName: 'Zeynep',
          lastName: 'Aydın',
          type: 'adult',
          dateOfBirth: '1991-06-14',
          document: { number: 'U13572468', nationality: 'TR', expiryDate: '2028-02-29' },
          checkedIn: false,
        },
        {
          id: 'p3',
          firstName: 'Ece',
          lastName: 'Aydın',
          type: 'child',
          dateOfBirth: '2017-10-05',
          document: null,
          checkedIn: false,
        },
      ],
    },
    {
      reference: 'PKK0DN',
      airline: 'pikko',
      flight: {
        number: 'PK 1403',
        origin: BER,
        destination: SAW,
        departureUtc: at(now, 26),
        arrivalUtc: at(now, 29),
      },
      passengers: [
        {
          id: 'p1',
          firstName: 'Selin',
          lastName: 'Arslan',
          type: 'adult',
          dateOfBirth: '1985-03-22',
          document: { number: 'U99887766', nationality: 'TR', expiryDate: '2030-01-01' },
          checkedIn: true,
        },
      ],
    },
  ];
}

const ORVENNA_CABIN: CabinSpec = {
  firstRow: 1,
  lastRow: 30,
  columns: ['A', 'B', 'C', 'D', 'E', 'F'],
  aisleAfter: ['C'],
  exitRows: [12, 13],
  extraLegroomRows: [1, 2, 3],
  overWingRows: { from: 10, to: 16 },
};

const PIKKO_CABIN: CabinSpec = {
  firstRow: 1,
  lastRow: 33,
  columns: ['A', 'B', 'C', 'D', 'E', 'F'],
  aisleAfter: ['C'],
  exitRows: [11, 12],
  extraLegroomRows: [1, 2],
  overWingRows: { from: 9, to: 15 },
};

export const CABIN_BY_AIRLINE: Record<AirlineId, CabinSpec> = {
  orvenna: ORVENNA_CABIN,
  pikko: PIKKO_CABIN,
};

/** Share of seats already taken when the demo starts. */
const INITIAL_OCCUPANCY = 0.45;

/**
 * Seats that look free but are taken by "someone else" the moment a passenger tries to
 * hold them. Makes the seat conflict reproducible for demos and end-to-end tests.
 */
export const CONTESTED_SEATS: Readonly<Record<string, string>> = {
  'OV 402': '3C',
};

/** Seats already taken on a flight, stable for the same flight number. */
export function initialOccupiedSeats(flightNumber: string, cabin: CabinLayout): string[] {
  const random = seededRandom(seedFrom(flightNumber));
  const contested = CONTESTED_SEATS[flightNumber];
  return allSeats(cabin)
    .filter((seat) => seat.id !== contested && random() < INITIAL_OCCUPANCY)
    .map((seat) => seat.id);
}
