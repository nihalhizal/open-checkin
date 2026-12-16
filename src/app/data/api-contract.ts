import { AirlineId, Booking } from '../domain/models';

/** Request and error shapes shared by the API client and the mock backend. */

export interface BookingLookupRequest {
  readonly airline: AirlineId;
  readonly reference: string;
  readonly lastName: string;
}

export type BookingLookupResponse = Booking;

export type ApiErrorCode = 'BOOKING_NOT_FOUND' | 'INTERNAL_ERROR' | 'NOT_IMPLEMENTED';

export interface ApiErrorBody {
  readonly code: ApiErrorCode;
  readonly message: string;
}
