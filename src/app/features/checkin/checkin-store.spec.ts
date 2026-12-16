import { TestBed } from '@angular/core/testing';
import { createBookings } from '../../data/mock-backend/fixtures';
import { CheckinStore } from './checkin-store';

function storeWith(reference: string): CheckinStore {
  TestBed.configureTestingModule({ providers: [CheckinStore] });
  const store = TestBed.inject(CheckinStore);
  const booking = createBookings(new Date()).find((b) => b.reference === reference);
  store.startSession(booking!);
  return store;
}

describe('CheckinStore', () => {
  it('starts with everyone who still needs to check in selected', () => {
    const store = storeWith('ORV7K2');
    expect(store.selectedPassengers().map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(store.readiness()).toEqual({
      ready: false,
      reason: 'details-missing',
      passengerIds: ['p2'],
    });
  });

  it('becomes ready when the passenger without details is deselected', () => {
    const store = storeWith('ORV7K2');
    store.toggle('p2');
    expect(store.readiness()).toEqual({ ready: true });
  });

  it('becomes ready when the missing details are saved', () => {
    const store = storeWith('ORV7K2');
    const can = store.booking()!.passengers[1]!;

    store.replacePassenger({
      ...can,
      document: { number: 'U7654321', nationality: 'TR', expiryDate: '2035-01-01' },
    });

    expect(store.readiness()).toEqual({ ready: true });
  });

  it('keeps an infant with their adult', () => {
    const store = storeWith('ORV3IN');
    store.toggle('p1');
    expect(store.selection().size).toBe(0);
  });
});

describe('CheckinStore seat choices', () => {
  const FREE = { amountMinor: 0, currency: 'EUR' } as const;
  const hold = (passengerId: string, seatId: string) => ({
    seatId,
    passengerId,
    expiresAtUtc: '2026-12-16T12:03:00Z',
  });

  it('needs a seat for everyone selected except infants', () => {
    const store = storeWith('ORV3IN');

    expect(store.seatPassengers().map((p) => p.firstName)).toEqual(['Elif']);
    expect(store.passengersWithoutSeat().map((p) => p.firstName)).toEqual(['Elif']);

    store.setHold(hold('p1', '7C'), FREE);
    expect(store.passengersWithoutSeat()).toEqual([]);
  });

  it('is complete only when details are complete and everyone has a seat', () => {
    const store = storeWith('ORV9CF');
    expect(store.seatsComplete()).toBe(false);

    store.setHold(hold('p1', '7C'), FREE);
    expect(store.seatsComplete()).toBe(true);
  });

  it('accepts a random seat as a choice and can clear it again', () => {
    const store = storeWith('ORV3IN');

    store.chooseRandomSeat('p1');
    expect(store.seatChoices().get('p1')).toEqual({ kind: 'random' });

    store.clearSeatChoice('p1');
    expect(store.passengersWithoutSeat().map((p) => p.id)).toEqual(['p1']);
  });

  it('ignores choices of passengers who were deselected', () => {
    const store = storeWith('ORV7K2');
    store.toggle('p2');
    store.setHold(hold('p2', '7C'), FREE);

    expect(store.seatChoices().has('p2')).toBe(false);
  });

  it('forgets seat choices when a new session starts', () => {
    const store = storeWith('ORV3IN');
    store.setHold(hold('p1', '7C'), FREE);

    store.startSession(createBookings(new Date()).find((b) => b.reference === 'ORV3IN')!);

    expect(store.seatChoices().size).toBe(0);
  });
});

describe('CheckinStore after check-in', () => {
  it('keeps the boarding passes and the updated booking, until a new session starts', () => {
    const store = storeWith('ORV9CF');
    const booking = store.booking()!;
    const checkedInBooking = {
      ...booking,
      passengers: booking.passengers.map((p) => ({ ...p, checkedIn: true })),
    };
    const pass = {
      passengerId: 'p1',
      seatId: '20C',
      seatAssigned: false,
      sequence: 80,
      boardingGroup: 1,
      gate: 'B11',
      boardingUtc: '2026-12-17T01:30:00.000Z',
    };

    store.completeCheckIn(checkedInBooking, [pass]);

    expect(store.checkedIn()).toBe(true);
    expect(store.boardingPasses()).toEqual([pass]);
    expect(store.booking()?.passengers[0]?.checkedIn).toBe(true);

    store.startSession(booking);
    expect(store.checkedIn()).toBe(false);
  });
});
