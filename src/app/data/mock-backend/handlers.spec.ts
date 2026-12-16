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

describe('mock backend: save travel document', () => {
  const departureOf = (db: MockDatabase) => db.findBooking('ORV7K2')!.flight.departureUtc;
  const save = (db: MockDatabase, passengerId: string, body: object) =>
    handleMockRequest(
      { method: 'PUT', path: `/api/bookings/ORV7K2/passengers/${passengerId}/document`, body },
      db,
    );

  it('stores a normalized document and returns the updated passenger', () => {
    const db = new MockDatabase();
    const response = save(db, 'p2', {
      number: ' u 7654321 ',
      nationality: 'TR',
      expiryDate: '2035-01-01',
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: 'p2', document: { number: 'U7654321' } });
    expect(db.findBooking('ORV7K2')!.passengers[1]!.document?.number).toBe('U7654321');
  });

  it('rejects a document that expires before departure, naming the field', () => {
    const db = new MockDatabase();
    const dayBefore = new Date(new Date(departureOf(db)).getTime() - 86_400_000)
      .toISOString()
      .slice(0, 10);

    const response = save(db, 'p2', {
      number: 'U7654321',
      nationality: 'TR',
      expiryDate: dayBefore,
    });

    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ code: 'INVALID_DOCUMENT', field: 'expiryDate' });
  });

  it('rejects an invalid document number', () => {
    const response = save(new MockDatabase(), 'p2', {
      number: '12',
      nationality: 'TR',
      expiryDate: '2035-01-01',
    });
    expect(response.body).toMatchObject({ code: 'INVALID_DOCUMENT', field: 'number' });
  });

  it('returns 404 for an unknown passenger', () => {
    const response = save(new MockDatabase(), 'p9', {
      number: 'U7654321',
      nationality: 'TR',
      expiryDate: '2035-01-01',
    });
    expect(response.status).toBe(404);
  });
});
