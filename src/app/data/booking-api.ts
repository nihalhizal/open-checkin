import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApiErrorBody,
  BookingLookupRequest,
  BookingLookupResponse,
  CheckInRequest,
  CheckInResponse,
  HoldSeatResponse,
  SaveDocumentRequest,
  SaveDocumentResponse,
  SeatMapResponse,
} from './api-contract';

export type ApiFailure = 'not-found' | 'invalid' | 'conflict' | 'expired' | 'server' | 'network';

@Injectable({ providedIn: 'root' })
export class BookingApi {
  private readonly http = inject(HttpClient);

  lookup(request: BookingLookupRequest): Observable<BookingLookupResponse> {
    return this.http.post<BookingLookupResponse>('/api/bookings/lookup', request);
  }

  saveDocument(
    reference: string,
    passengerId: string,
    document: SaveDocumentRequest,
  ): Observable<SaveDocumentResponse> {
    return this.http.put<SaveDocumentResponse>(
      `/api/bookings/${encodeURIComponent(reference)}/passengers/${encodeURIComponent(passengerId)}/document`,
      document,
    );
  }

  seatMap(reference: string): Observable<SeatMapResponse> {
    return this.http.get<SeatMapResponse>(
      `/api/bookings/${encodeURIComponent(reference)}/seat-map`,
    );
  }

  holdSeat(reference: string, passengerId: string, seatId: string): Observable<HoldSeatResponse> {
    return this.http.put<HoldSeatResponse>(this.holdUrl(reference, passengerId), { seatId });
  }

  releaseHold(reference: string, passengerId: string): Observable<void> {
    return this.http.delete<void>(this.holdUrl(reference, passengerId));
  }

  checkIn(reference: string, request: CheckInRequest): Observable<CheckInResponse> {
    return this.http.post<CheckInResponse>(
      `/api/bookings/${encodeURIComponent(reference)}/check-in`,
      request,
    );
  }

  private holdUrl(reference: string, passengerId: string): string {
    return `/api/bookings/${encodeURIComponent(reference)}/passengers/${encodeURIComponent(passengerId)}/hold`;
  }
}

/** Maps any error from the HTTP layer to the few cases the UI distinguishes. */
export function toApiFailure(error: unknown): ApiFailure {
  if (!(error instanceof HttpErrorResponse)) {
    return 'server';
  }
  if (error.status === 0) {
    return 'network';
  }
  const body = error.error as Partial<ApiErrorBody> | null;
  switch (body?.code) {
    case 'BOOKING_NOT_FOUND':
    case 'PASSENGER_NOT_FOUND':
      return 'not-found';
    case 'INVALID_DOCUMENT':
      return 'invalid';
    case 'SEAT_TAKEN':
    case 'NO_SEATS_LEFT':
      return 'conflict';
    case 'HOLD_EXPIRED':
      return 'expired';
    default:
      return 'server';
  }
}
