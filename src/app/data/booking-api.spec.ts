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

describe('toApiFailure for document saves', () => {
  it('maps INVALID_DOCUMENT to invalid and PASSENGER_NOT_FOUND to not-found', () => {
    expect(
      toApiFailure(new HttpErrorResponse({ status: 422, error: { code: 'INVALID_DOCUMENT' } })),
    ).toBe('invalid');
    expect(
      toApiFailure(new HttpErrorResponse({ status: 404, error: { code: 'PASSENGER_NOT_FOUND' } })),
    ).toBe('not-found');
  });
});

describe('toApiFailure for check-in', () => {
  it('tells an expired seat hold apart from other conflicts', () => {
    const failure = (code: string) =>
      toApiFailure(new HttpErrorResponse({ status: 409, error: { code } }));
    expect(failure('HOLD_EXPIRED')).toBe('expired');
    expect(failure('NO_SEATS_LEFT')).toBe('conflict');
    expect(failure('INVALID_SELECTION')).toBe('server');
  });
});
