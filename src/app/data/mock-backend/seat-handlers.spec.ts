import { ApiErrorBody, HoldSeatResponse, SeatMapResponse } from '../api-contract';
import { HOLD_DURATION_MS } from '../../domain/rules/seat-hold';
import { handleMockRequest } from './handlers';
import { MockDatabase, SeatChange } from './mock-database';

const NOW = Date.UTC(2026, 11, 16, 12, 0, 0);

function setup() {
  const db = new MockDatabase();
  const request = (method: string, path: string, body: unknown = null, nowMs = NOW) =>
    handleMockRequest({ method, path, body }, db, nowMs);
  const seatMap = (reference: string, nowMs = NOW) =>
    request('GET', `/api/bookings/${reference}/seat-map`, null, nowMs).body as SeatMapResponse;
  const hold = (reference: string, passengerId: string, seatId: string, nowMs = NOW) =>
    request('PUT', `/api/bookings/${reference}/passengers/${passengerId}/hold`, { seatId }, nowMs);
  const freeSeat = (reference: string) => {
    const map = seatMap(reference).seatMap;
    const free = map.cabin.rows
      .flatMap((row) => row.seats)
      .find((seat) => !map.occupiedSeatIds.includes(seat.id) && seat.id !== '3C');
    if (!free) throw new Error('No free seat');
    return free.id;
  };
  return { db, request, seatMap, hold, freeSeat };
}

describe('mock backend: seat map', () => {
  it('returns the cabin of the booking flight with stable occupied seats', () => {
    const { seatMap } = setup();

    const first = seatMap('ORV7K2');
    const again = new MockDatabase();
    const second = handleMockRequest(
      { method: 'GET', path: '/api/bookings/ORV7K2/seat-map', body: null },
      again,
      NOW,
    ).body as SeatMapResponse;

    expect(first.seatMap.flightNumber).toBe('OV 218');
    expect(first.seatMap.cabin.rows).toHaveLength(30);
    expect(first.seatMap.occupiedSeatIds.length).toBeGreaterThan(40);
    expect(second.seatMap.occupiedSeatIds).toEqual(first.seatMap.occupiedSeatIds);
    expect(first.holds).toEqual([]);
  });

  it('uses the cabin of the airline', () => {
    expect(setup().seatMap('PKK4LW').seatMap.cabin.rows).toHaveLength(33);
  });

  it('returns 404 for an unknown booking', () => {
    expect(setup().request('GET', '/api/bookings/NOPE00/seat-map').status).toBe(404);
  });
});

describe('mock backend: seat holds', () => {
  it('holds a free seat for three minutes and returns it with the seat map', () => {
    const { hold, seatMap, freeSeat } = setup();
    const seatId = freeSeat('ORV7K2');

    const response = hold('ORV7K2', 'p1', seatId);

    expect(response.status).toBe(200);
    expect(response.body).toEqual<HoldSeatResponse>({
      seatId,
      passengerId: 'p1',
      expiresAtUtc: new Date(NOW + HOLD_DURATION_MS).toISOString(),
    });
    expect(seatMap('ORV7K2').holds).toEqual([response.body]);
  });

  it('moves a passenger hold to the new seat', () => {
    const { hold, seatMap, request } = setup();
    const free = seatMap('ORV7K2')
      .seatMap.cabin.rows.flatMap((row) => row.seats)
      .filter((seat) => !seatMap('ORV7K2').seatMap.occupiedSeatIds.includes(seat.id));

    hold('ORV7K2', 'p1', free[0]!.id);
    hold('ORV7K2', 'p1', free[1]!.id);

    expect(seatMap('ORV7K2').holds.map((h) => h.seatId)).toEqual([free[1]!.id]);
    expect(request('DELETE', '/api/bookings/ORV7K2/passengers/p1/hold').status).toBe(204);
    expect(seatMap('ORV7K2').holds).toEqual([]);
  });

  it('rejects an occupied seat with 409', () => {
    const { hold, seatMap } = setup();
    const occupied = seatMap('ORV7K2').seatMap.occupiedSeatIds[0]!;

    const response = hold('ORV7K2', 'p1', occupied);

    expect(response.status).toBe(409);
    expect((response.body as ApiErrorBody).code).toBe('SEAT_TAKEN');
  });

  it('rejects unknown seats and passengers', () => {
    const { hold } = setup();

    expect((hold('ORV7K2', 'p1', '99Z').body as ApiErrorBody).code).toBe('SEAT_NOT_FOUND');
    expect(hold('ORV7K2', 'nobody', '20A').status).toBe(404);
  });

  it('releases holds after they expire', () => {
    const { hold, seatMap, freeSeat } = setup();

    hold('ORV7K2', 'p1', freeSeat('ORV7K2'));

    expect(seatMap('ORV7K2', NOW + HOLD_DURATION_MS - 1).holds).toHaveLength(1);
    expect(seatMap('ORV7K2', NOW + HOLD_DURATION_MS).holds).toEqual([]);
  });

  it('loses the race for the contested demo seat and tells open feeds', () => {
    const { db, hold, seatMap } = setup();
    const changes: SeatChange[] = [];
    db.seatChanges.subscribe((change) => changes.push(change));

    expect(seatMap('ORV9CF').seatMap.occupiedSeatIds).not.toContain('3C');

    const response = hold('ORV9CF', 'p1', '3C');

    expect(response.status).toBe(409);
    expect(changes).toEqual([{ flightNumber: 'OV 402', event: { kind: 'taken', seatId: '3C' } }]);
    expect(seatMap('ORV9CF').seatMap.occupiedSeatIds).toContain('3C');
  });
});
