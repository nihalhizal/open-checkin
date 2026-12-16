import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MOCK_API_LATENCY, mockApiInterceptor } from './mock-api.interceptor';

describe('mockApiInterceptor', () => {
  let http: HttpClient;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([mockApiInterceptor])),
        { provide: MOCK_API_LATENCY, useValue: { minMs: 500, maxMs: 500 } },
      ],
    });
    http = TestBed.inject(HttpClient);
  });

  afterEach(() => vi.useRealTimers());

  const lookupBody = { airline: 'orvenna', reference: 'ORV7K2', lastName: 'Yılmaz' };

  it('answers /api requests only after the simulated latency', () => {
    const next = vi.fn();
    http.post('/api/bookings/lookup', lookupBody).subscribe(next);

    vi.advanceTimersByTime(499);
    expect(next).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ reference: 'ORV7K2' }));
  });

  it('turns error responses into HttpErrorResponse with the API error body', () => {
    const error = vi.fn();
    http.post('/api/bookings/lookup', { ...lookupBody, lastName: 'Nobody' }).subscribe({ error });

    vi.advanceTimersByTime(500);

    const response = error.mock.calls[0]?.[0] as HttpErrorResponse;
    expect(response).toBeInstanceOf(HttpErrorResponse);
    expect(response.status).toBe(404);
    expect(response.error).toEqual(expect.objectContaining({ code: 'BOOKING_NOT_FOUND' }));
  });

  it('cancels the pending response when the subscriber unsubscribes', () => {
    const next = vi.fn();
    const subscription = http.post('/api/bookings/lookup', lookupBody).subscribe(next);

    subscription.unsubscribe();
    vi.advanceTimersByTime(500);

    expect(next).not.toHaveBeenCalled();
  });
});
