import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApiErrorBody,
  BookingLookupRequest,
  BookingLookupResponse,
  SaveDocumentRequest,
  SaveDocumentResponse,
} from './api-contract';

export type ApiFailure = 'not-found' | 'invalid' | 'server' | 'network';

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
    default:
      return 'server';
  }
}
