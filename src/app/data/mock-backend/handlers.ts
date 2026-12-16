import { lastNamesMatch, normalizeBookingReference } from '../../domain/rules/booking-lookup';
import {
  DOCUMENT_NUMBER_PATTERN,
  isValidOnDeparture,
  normalizeDocumentNumber,
} from '../../domain/rules/travel-document';
import { SeatHold } from '../../domain/models';
import { findSeat } from '../../domain/rules/cabin';
import {
  ApiErrorBody,
  BookingLookupRequest,
  HoldSeatRequest,
  SaveDocumentRequest,
  SeatMapResponse,
} from '../api-contract';
import { CONTESTED_SEATS, DEMO_ERROR_REFERENCES } from './fixtures';
import { MockDatabase, StoredHold } from './mock-database';

export interface MockRequest {
  readonly method: string;
  /** Path without origin, e.g. /api/bookings/lookup */
  readonly path: string;
  readonly body: unknown;
}

export interface MockResponse {
  readonly status: number;
  readonly body: unknown;
}

/** Routes a request to a handler. Pure apart from reading the database. */
export function handleMockRequest(
  request: MockRequest,
  db: MockDatabase,
  nowMs: number = Date.now(),
): MockResponse {
  if (request.method === 'POST' && request.path === '/api/bookings/lookup') {
    return lookupBooking(request.body as BookingLookupRequest, db);
  }
  const documentRoute = /^\/api\/bookings\/([A-Z0-9]+)\/passengers\/([\w-]+)\/document$/.exec(
    request.path,
  );
  if (request.method === 'PUT' && documentRoute) {
    const [, reference = '', passengerId = ''] = documentRoute;
    return saveDocument(reference, passengerId, request.body as SaveDocumentRequest, db);
  }
  const seatMapRoute = /^\/api\/bookings\/([A-Z0-9]+)\/seat-map$/.exec(request.path);
  if (request.method === 'GET' && seatMapRoute) {
    return seatMap(seatMapRoute[1] ?? '', db, nowMs);
  }
  const holdRoute = /^\/api\/bookings\/([A-Z0-9]+)\/passengers\/([\w-]+)\/hold$/.exec(request.path);
  if (holdRoute) {
    const [, reference = '', passengerId = ''] = holdRoute;
    if (request.method === 'PUT') {
      return holdSeat(reference, passengerId, request.body as HoldSeatRequest, db, nowMs);
    }
    if (request.method === 'DELETE') {
      return releaseHold(reference, passengerId, db, nowMs);
    }
  }
  return error(404, 'NOT_IMPLEMENTED', `No mock handler for ${request.method} ${request.path}`);
}

function lookupBooking(body: BookingLookupRequest, db: MockDatabase): MockResponse {
  const reference = normalizeBookingReference(body.reference);

  if (reference === DEMO_ERROR_REFERENCES.serverError) {
    return error(500, 'INTERNAL_ERROR', 'Simulated server error');
  }

  const booking = db.bookings.find(
    (candidate) =>
      candidate.airline === body.airline &&
      candidate.reference === reference &&
      candidate.passengers.some((p) => lastNamesMatch(p.lastName, body.lastName)),
  );

  return booking
    ? { status: 200, body: booking }
    : error(404, 'BOOKING_NOT_FOUND', 'No booking matches these details');
}

/** The server validates again: client-side validation is a convenience, not a guarantee. */
function saveDocument(
  reference: string,
  passengerId: string,
  body: SaveDocumentRequest,
  db: MockDatabase,
): MockResponse {
  const booking = db.findBooking(reference);
  const passenger = booking?.passengers.find((p) => p.id === passengerId);
  if (!booking || !passenger) {
    return error(404, 'PASSENGER_NOT_FOUND', 'Passenger not found');
  }

  const number = normalizeDocumentNumber(body.number);
  if (!DOCUMENT_NUMBER_PATTERN.test(number)) {
    return error(422, 'INVALID_DOCUMENT', 'Invalid document number', 'number');
  }
  if (!isValidOnDeparture(body.expiryDate, booking.flight.departureUtc)) {
    return error(422, 'INVALID_DOCUMENT', 'Document expires before departure', 'expiryDate');
  }

  const updated = { ...passenger, document: { ...body, number } };
  db.updatePassenger(reference, updated);
  return { status: 200, body: updated };
}

function seatMap(reference: string, db: MockDatabase, nowMs: number): MockResponse {
  const booking = db.findBooking(reference);
  if (!booking) {
    return error(404, 'BOOKING_NOT_FOUND', 'No booking matches these details');
  }
  const { seatMap, holds } = db.seatMapFor(booking, nowMs);
  const body: SeatMapResponse = { seatMap, holds: holds.map(toSeatHold) };
  return { status: 200, body };
}

function holdSeat(
  reference: string,
  passengerId: string,
  body: HoldSeatRequest,
  db: MockDatabase,
  nowMs: number,
): MockResponse {
  const booking = db.findBooking(reference);
  const passenger = booking?.passengers.find((p) => p.id === passengerId);
  if (!booking || !passenger) {
    return error(404, 'PASSENGER_NOT_FOUND', 'Passenger not found');
  }
  const { seatMap } = db.seatMapFor(booking, nowMs);
  if (!findSeat(seatMap.cabin, body.seatId)) {
    return error(404, 'SEAT_NOT_FOUND', `Seat ${body.seatId} does not exist`);
  }

  const flightNumber = booking.flight.number;
  if (CONTESTED_SEATS[flightNumber] === body.seatId) {
    // Demo conflict: another passenger wins the race for this seat.
    db.occupySeat(flightNumber, body.seatId, nowMs);
  }
  if (!db.isSeatFree(booking, body.seatId, nowMs)) {
    return error(409, 'SEAT_TAKEN', `Seat ${body.seatId} was just taken`);
  }

  return { status: 200, body: toSeatHold(db.holdSeat(booking, passengerId, body.seatId, nowMs)) };
}

function releaseHold(
  reference: string,
  passengerId: string,
  db: MockDatabase,
  nowMs: number,
): MockResponse {
  const booking = db.findBooking(reference);
  if (!booking?.passengers.some((p) => p.id === passengerId)) {
    return error(404, 'PASSENGER_NOT_FOUND', 'Passenger not found');
  }
  db.releaseHold(booking, passengerId, nowMs);
  return { status: 204, body: null };
}

function toSeatHold(hold: StoredHold): SeatHold {
  return { seatId: hold.seatId, passengerId: hold.passengerId, expiresAtUtc: hold.expiresAtUtc };
}

function error(
  status: number,
  code: ApiErrorBody['code'],
  message: string,
  field?: string,
): MockResponse {
  const body: ApiErrorBody = field ? { code, message, field } : { code, message };
  return { status, body };
}
