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
