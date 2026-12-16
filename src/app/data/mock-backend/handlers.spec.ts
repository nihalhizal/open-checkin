import { ApiErrorBody } from '../api-contract';
import { handleMockRequest } from './handlers';
import { MockDatabase } from './mock-database';

describe('mock backend: booking lookup', () => {
  const db = new MockDatabase();
  const lookup = (body: object) =>
    handleMockRequest({ method: 'POST', path: '/api/bookings/lookup', body }, db);

  it('finds a booking by reference and any passenger last name, ignoring case and diacritics', () => {
    const response = lookup({ airline: 'orvenna', reference: 'orv7k2', lastName: 'YILMAZ' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ reference: 'ORV7K2', airline: 'orvenna' });
  });

  it('does not reveal a booking of another airline', () => {
    const response = lookup({ airline: 'pikko', reference: 'ORV7K2', lastName: 'Yılmaz' });

    expect(response.status).toBe(404);
    expect((response.body as ApiErrorBody).code).toBe('BOOKING_NOT_FOUND');
  });

  it('returns 404 when the last name does not match', () => {
    expect(lookup({ airline: 'orvenna', reference: 'ORV7K2', lastName: 'Kaya' }).status).toBe(404);
  });

  it('simulates a server error for the demo reference ERR500', () => {
    const response = lookup({ airline: 'pikko', reference: 'ERR500', lastName: 'Test' });

    expect(response.status).toBe(500);
    expect((response.body as ApiErrorBody).code).toBe('INTERNAL_ERROR');
  });

  it('answers unknown endpoints with NOT_IMPLEMENTED', () => {
    const response = handleMockRequest({ method: 'GET', path: '/api/unknown', body: null }, db);

    expect(response.status).toBe(404);
    expect((response.body as ApiErrorBody).code).toBe('NOT_IMPLEMENTED');
  });
});
