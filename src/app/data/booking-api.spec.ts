import { HttpErrorResponse } from '@angular/common/http';
import { toApiFailure } from './booking-api';

describe('toApiFailure', () => {
  it('maps status 0 to a network failure', () => {
    expect(toApiFailure(new HttpErrorResponse({ status: 0 }))).toBe('network');
  });

  it('maps BOOKING_NOT_FOUND to not-found', () => {
    const error = new HttpErrorResponse({ status: 404, error: { code: 'BOOKING_NOT_FOUND' } });
    expect(toApiFailure(error)).toBe('not-found');
  });

  it.each([
    new HttpErrorResponse({ status: 500, error: { code: 'INTERNAL_ERROR' } }),
    new HttpErrorResponse({ status: 404, error: null }),
    new Error('unexpected'),
  ])('treats anything else as a server failure', (error) => {
    expect(toApiFailure(error)).toBe('server');
  });
});
