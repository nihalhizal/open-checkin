import { ApiErrorBody, CheckInResponse, SeatMapResponse } from '../api-contract';
import { HOLD_DURATION_MS } from '../../domain/rules/seat-hold';
import { handleMockRequest } from './handlers';
import { MockDatabase, SeatChange } from './mock-database';

const NOW = Date.UTC(2026, 11, 16, 12, 0, 0);

function setup() {
  const db = new MockDatabase();
  const request = (method: string, path: string, body: unknown = null, nowMs = NOW) =>
    handleMockRequest({ method, path, body }, db, nowMs);
  const freeSeats = (reference: string) => {
    const map = (request('GET', `/api/bookings/${reference}/seat-map`).body as SeatMapResponse)
      .seatMap;
    return map.cabin.rows
      .flatMap((row) => row.seats)
      .filter((seat) => !map.occupiedSeatIds.includes(seat.id) && seat.id !== '3C')
      .map((seat) => seat.id);
  };
  const hold = (reference: string, passengerId: string, seatId: string) =>
    request('PUT', `/api/bookings/${reference}/passengers/${passengerId}/hold`, { seatId });
  const checkIn = (
    reference: string,
    passengerIds: string[],
    randomSeatPassengerIds: string[] = [],
    nowMs = NOW,
  ) =>
    request(
      'POST',
      `/api/bookings/${reference}/check-in`,
      { passengerIds, randomSeatPassengerIds },
      nowMs,
    );
  return { db, request, freeSeats, hold, checkIn };
}

describe('mock backend: check-in', () => {
  it('turns held seats into boarding passes and marks passengers as checked in', () => {
    const { db, freeSeats, hold, checkIn } = setup();
    const seat = freeSeats('ORV9CF')[0]!;
    hold('ORV9CF', 'p1', seat);
    const changes: SeatChange[] = [];
    db.seatChanges.subscribe((change) => changes.push(change));

    const response = checkIn('ORV9CF', ['p1']);
    const body = response.body as CheckInResponse;

    expect(response.status).toBe(200);
    expect(body.boardingPasses).toEqual([
      expect.objectContaining({ passengerId: 'p1', seatId: seat, seatAssigned: false }),
    ]);
    expect(body.boardingPasses[0]!.gate).toMatch(/^[ABC]\d+$/);
    expect(body.booking.passengers.find((p) => p.id === 'p1')?.checkedIn).toBe(true);
    expect(changes).toContainEqual({
      flightNumber: 'OV 402',
      event: { kind: 'taken', seatId: seat },
    });
  });

  it('refuses when a seat hold has expired, and changes nothing', () => {
    const { db, freeSeats, hold, checkIn } = setup();
    hold('ORV9CF', 'p1', freeSeats('ORV9CF')[0]!);

    const response = checkIn('ORV9CF', ['p1'], [], NOW + HOLD_DURATION_MS + 1);

    expect(response.status).toBe(409);
    expect((response.body as ApiErrorBody).code).toBe('HOLD_EXPIRED');
    expect(db.findBooking('ORV9CF')?.passengers[0]?.checkedIn).toBe(false);
  });

  it('assigns free standard seats to passengers who asked for a random seat', () => {
    const { checkIn } = setup();

    const body = checkIn('PKK4LW', ['p1', 'p2'], ['p1', 'p2']).body as CheckInResponse;
    const seats = body.boardingPasses.map((pass) => pass.seatId);

    expect(body.boardingPasses.every((pass) => pass.seatAssigned)).toBe(true);
    expect(new Set(seats).size).toBe(2);
    // Pikko: exit rows 11–12, extra legroom rows 1–2.
    for (const seat of seats) {
      expect(Number.parseInt(seat, 10)).toBeGreaterThan(2);
      expect([11, 12]).not.toContain(Number.parseInt(seat, 10));
    }
  });

  it('gives each pass its own sequence number', () => {
    const { checkIn } = setup();

    const passes = (checkIn('PKK4LW', ['p1', 'p2'], ['p1', 'p2']).body as CheckInResponse)
      .boardingPasses;

    expect(passes[1]!.sequence).toBe(passes[0]!.sequence + 1);
  });

  it('puts a lap infant on the adult’s boarding pass', () => {
    const { db, freeSeats, hold, checkIn } = setup();
    const booking = db.findBooking('ORV3IN')!;
    const infant = booking.passengers.find((p) => p.type === 'infant')!;
    db.updatePassenger('ORV3IN', {
      ...infant,
      document: { number: 'U7654321', nationality: 'TR', expiryDate: '2031-01-01' },
    });
    const adultId = infant.accompanyingAdultId!;
    hold('ORV3IN', adultId, freeSeats('ORV3IN')[0]!);

    const body = checkIn('ORV3IN', [adultId, infant.id]).body as CheckInResponse;

    expect(body.boardingPasses).toHaveLength(1);
    expect(body.boardingPasses[0]).toMatchObject({ passengerId: adultId, infantId: infant.id });
  });

  it('rejects an infant without the adult, missing documents or a second check-in', () => {
    const { freeSeats, hold, checkIn } = setup();

    expect(checkIn('ORV3IN', ['p2']).status).toBe(422);
    expect(checkIn('ORV9CF', []).status).toBe(422);
    hold('ORV9CF', 'p1', freeSeats('ORV9CF')[0]!);
    expect(checkIn('ORV9CF', ['p1']).status).toBe(200);
    expect(checkIn('ORV9CF', ['p1'], ['p1']).status).toBe(422);
  });
});
