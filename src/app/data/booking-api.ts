import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiErrorBody, BookingLookupRequest, BookingLookupResponse } from './api-contract';

export type ApiFailure = 'not-found' | 'server' | 'network';

@Injectable({ providedIn: 'root' })
export class BookingApi {
  private readonly http = inject(HttpClient);

  lookup(request: BookingLookupRequest): Observable<BookingLookupResponse> {
    return this.http.post<BookingLookupResponse>('/api/bookings/lookup', request);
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
  return body?.code === 'BOOKING_NOT_FOUND' ? 'not-found' : 'server';
}
