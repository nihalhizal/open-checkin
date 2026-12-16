import { AirlineId, Booking, Passenger, TravelDocument } from '../domain/models';

/** Request and error shapes shared by the API client and the mock backend. */

export interface BookingLookupRequest {
  readonly airline: AirlineId;
  readonly reference: string;
  readonly lastName: string;
}

export type BookingLookupResponse = Booking;

export type SaveDocumentRequest = TravelDocument;
export type SaveDocumentResponse = Passenger;

export type ApiErrorCode =
  | 'BOOKING_NOT_FOUND'
  | 'PASSENGER_NOT_FOUND'
  | 'INVALID_DOCUMENT'
  | 'INTERNAL_ERROR'
  | 'NOT_IMPLEMENTED';

export interface ApiErrorBody {
  readonly code: ApiErrorCode;
  readonly message: string;
  /** For validation errors: which request field was rejected. */
  readonly field?: string;
}
