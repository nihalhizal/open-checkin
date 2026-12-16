import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { InjectionToken, inject } from '@angular/core';
import { mergeMap, of, throwError, timer } from 'rxjs';
import { handleMockRequest } from '../../data/mock-backend/handlers';
import { MockDatabase } from '../../data/mock-backend/mock-database';

export interface MockLatency {
  readonly minMs: number;
  readonly maxMs: number;
}

/** Simulated network latency. Tests provide { minMs: 0, maxMs: 0 }. */
export const MOCK_API_LATENCY = new InjectionToken<MockLatency>('MOCK_API_LATENCY', {
  factory: () => ({ minMs: 350, maxMs: 1100 }),
});

/**
 * Stands in for a real backend: answers every /api request from in-memory data,
 * after a random delay, and fails with real HttpErrorResponses. Because it is an
 * interceptor, the services above it use HttpClient exactly as they would in production.
 */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  const url = new URL(req.url, 'http://mock.local');
  if (!url.pathname.startsWith('/api/')) {
    return next(req);
  }

  const db = inject(MockDatabase);
  const latency = inject(MOCK_API_LATENCY);
  const delayMs = latency.minMs + Math.random() * (latency.maxMs - latency.minMs);

  return timer(delayMs).pipe(
    mergeMap(() => {
      const response = handleMockRequest(
        { method: req.method, path: url.pathname, body: req.body },
        db,
      );
      if (response.status >= 400) {
        return throwError(
          () =>
            new HttpErrorResponse({
              status: response.status,
              error: response.body,
              url: req.url,
            }),
        );
      }
      return of(new HttpResponse({ status: response.status, body: response.body, url: req.url }));
    }),
  );
};
