import {
  AirlineId,
  BoardingPass,
  Booking,
  Passenger,
  SeatHold,
  SeatMap,
  TravelDocument,
} from '../domain/models';

/** Request and error shapes shared by the API client and the mock backend. */

export interface BookingLookupRequest {
  readonly airline: AirlineId;
  readonly reference: string;
  readonly lastName: string;
}

export type BookingLookupResponse = Booking;

export type SaveDocumentRequest = TravelDocument;
export type SaveDocumentResponse = Passenger;

export interface SeatMapResponse {
  readonly seatMap: SeatMap;
  /** Holds this booking already has, so a reload does not lose them. */
  readonly holds: readonly SeatHold[];
}

export interface HoldSeatRequest {
  readonly seatId: string;
}

export type HoldSeatResponse = SeatHold;

export interface CheckInRequest {
  /** Everyone checking in now, infants included. */
  readonly passengerIds: readonly string[];
  /** Passengers who asked for a free seat assigned by the airline. */
  readonly randomSeatPassengerIds: readonly string[];
}

export interface CheckInResponse {
  /** The booking with these passengers marked as checked in. */
  readonly booking: Booking;
  readonly boardingPasses: readonly BoardingPass[];
}

export type ApiErrorCode =
  | 'BOOKING_NOT_FOUND'
  | 'PASSENGER_NOT_FOUND'
  | 'INVALID_DOCUMENT'
  | 'SEAT_NOT_FOUND'
  | 'SEAT_TAKEN'
  | 'HOLD_EXPIRED'
  | 'NO_SEATS_LEFT'
  | 'INVALID_SELECTION'
  | 'INTERNAL_ERROR'
  | 'NOT_IMPLEMENTED';

export interface ApiErrorBody {
  readonly code: ApiErrorCode;
  readonly message: string;
  /** For validation errors: which request field was rejected. */
  readonly field?: string;
}
