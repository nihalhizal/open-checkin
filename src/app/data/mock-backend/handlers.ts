import { lastNamesMatch, normalizeBookingReference } from '../../domain/rules/booking-lookup';
import {
  DOCUMENT_NUMBER_PATTERN,
  isValidOnDeparture,
  normalizeDocumentNumber,
} from '../../domain/rules/travel-document';
import { BoardingPass, Booking, SeatHold } from '../../domain/models';
import {
  assignRandomSeats,
  boardingGroup,
  boardingTimeUtc,
  randomSeatCandidates,
} from '../../domain/rules/boarding';
import { findSeat } from '../../domain/rules/cabin';
import {
  ApiErrorBody,
  BookingLookupRequest,
  CheckInRequest,
  CheckInResponse,
  HoldSeatRequest,
  SaveDocumentRequest,
  SeatMapResponse,
} from '../api-contract';
import { CONTESTED_SEATS, DEMO_ERROR_REFERENCES, gateFor } from './fixtures';
import { MockDatabase, StoredHold } from './mock-database';
import { seedFrom, seededRandom } from './random';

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
  const checkInRoute = /^\/api\/bookings\/([A-Z0-9]+)\/check-in$/.exec(request.path);
  if (request.method === 'POST' && checkInRoute) {
    return checkIn(checkInRoute[1] ?? '', request.body as CheckInRequest, db, nowMs);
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

/**
 * Confirms check-in. Every passenger who needs a seat must still hold one, or have asked
 * for a free random seat; nothing changes unless the whole request is valid.
 */
function checkIn(
  reference: string,
  body: CheckInRequest,
  db: MockDatabase,
  nowMs: number,
): MockResponse {
  const booking = db.findBooking(reference);
  if (!booking) {
    return error(404, 'BOOKING_NOT_FOUND', 'No booking matches these details');
  }
  const ids = new Set(body.passengerIds);
  const selected = booking.passengers.filter((p) => ids.has(p.id));
  const invalid =
    selected.length === 0 ||
    selected.length !== ids.size ||
    selected.some((p) => p.checkedIn || p.document === null) ||
    selected.some((p) => p.accompanyingAdultId && !ids.has(p.accompanyingAdultId));
  if (invalid) {
    return error(422, 'INVALID_SELECTION', 'These passengers cannot check in together');
  }

  const { seatMap, holds } = db.seatMapFor(booking, nowMs);
  const randomIds = new Set(body.randomSeatPassengerIds);
  const seated = selected.filter((p) => p.type !== 'infant');
  const heldSeats = new Map(holds.map((h) => [h.passengerId, h.seatId]));
  const missing = seated.find((p) => !randomIds.has(p.id) && !heldSeats.has(p.id));
  if (missing) {
    return error(409, 'HOLD_EXPIRED', `The seat hold of ${missing.id} has expired`, missing.id);
  }

  const needRandom = seated.filter((p) => randomIds.has(p.id));
  const candidates = randomSeatCandidates(seatMap.cabin, (id) => db.isSeatFree(booking, id, nowMs));
  const random = seededRandom(seedFrom(`${reference}:${nowMs}`));
  const randomSeats = assignRandomSeats(candidates, needRandom.length, random);
  if (!randomSeats) {
    return error(409, 'NO_SEATS_LEFT', 'Not enough free seats to assign');
  }
  const assigned = new Map(needRandom.map((p, i) => [p.id, randomSeats[i]?.id ?? '']));

  const seatOf = (passengerId: string) =>
    assigned.get(passengerId) ?? heldSeats.get(passengerId) ?? '';
  const sequences = db.confirmSeats(
    booking,
    seated.map((p) => seatOf(p.id)),
    nowMs,
  );
  const boarding = boardingTimeUtc(booking.flight.departureUtc);
  const gate = gateFor(booking.flight.number);

  const boardingPasses = seated.map((passenger, index): BoardingPass => {
    const seatId = seatOf(passenger.id);
    const infant = selected.find((p) => p.accompanyingAdultId === passenger.id);
    const pass: BoardingPass = {
      passengerId: passenger.id,
      seatId,
      seatAssigned: assigned.has(passenger.id),
      sequence: sequences[index] ?? 0,
      boardingGroup: boardingGroup(seatMap.cabin, Number.parseInt(seatId, 10)),
      gate,
      boardingUtc: boarding,
    };
    return infant ? { ...pass, infantId: infant.id } : pass;
  });

  for (const passenger of selected) {
    db.updatePassenger(reference, { ...passenger, checkedIn: true });
  }
  const response: CheckInResponse = {
    booking: db.findBooking(reference) as Booking,
    boardingPasses,
  };
  return { status: 200, body: response };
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
