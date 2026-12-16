import { lastNamesMatch, normalizeBookingReference } from '../../domain/rules/booking-lookup';
import { ApiErrorBody, BookingLookupRequest } from '../api-contract';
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

function error(status: number, code: ApiErrorBody['code'], message: string): MockResponse {
  const body: ApiErrorBody = { code, message };
  return { status, body };
}
