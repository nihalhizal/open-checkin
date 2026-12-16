import { lastNamesMatch, normalizeBookingReference } from '../../domain/rules/booking-lookup';
import {
  DOCUMENT_NUMBER_PATTERN,
  isValidOnDeparture,
  normalizeDocumentNumber,
} from '../../domain/rules/travel-document';
import { ApiErrorBody, BookingLookupRequest, SaveDocumentRequest } from '../api-contract';
import { DEMO_ERROR_REFERENCES } from './fixtures';
import { MockDatabase } from './mock-database';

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
export function handleMockRequest(request: MockRequest, db: MockDatabase): MockResponse {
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

function error(
  status: number,
  code: ApiErrorBody['code'],
  message: string,
  field?: string,
): MockResponse {
  const body: ApiErrorBody = field ? { code, message, field } : { code, message };
  return { status, body };
}
