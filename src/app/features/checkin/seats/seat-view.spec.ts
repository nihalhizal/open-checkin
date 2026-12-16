import { Passenger, Seat } from '../../../domain/models';
import { buildCabin } from '../../../domain/rules/cabin';
import { EligibilityResult, buildSeatViews, initials, isSelectable } from './seat-view';

const cabin = buildCabin({
  firstRow: 1,
  lastRow: 13,
  columns: ['A', 'B', 'C', 'D', 'E', 'F'],
  aisleAfter: ['C'],
  exitRows: [12, 13],
  extraLegroomRows: [],
  overWingRows: { from: 10, to: 13 },
});

const passenger = (id: string, firstName: string): Passenger => ({
  id,
  firstName,
  lastName: 'Yılmaz',
  type: 'adult',
  dateOfBirth: '1990-01-01',
  document: null,
  checkedIn: false,
});
const AYSE = passenger('p1', 'Ayşe');
const CAN = passenger('p2', 'Can');

const noExitRow = (seat: Seat): EligibilityResult =>
  seat.exitRow ? { eligible: false, reason: 'exit-row-age' } : { eligible: true };

function views(activePassengerId: string | null = 'p1') {
  return buildSeatViews({
    cabin,
    occupiedSeatIds: new Set(['1A', '3C']),
    holds: [
      { seatId: '5A', passengerId: 'p1', expiresAtUtc: '2026-12-16T12:03:00Z' },
      { seatId: '5B', passengerId: 'p2', expiresAtUtc: '2026-12-16T12:03:00Z' },
    ],
    passengers: [AYSE, CAN],
    activePassengerId,
    eligibility: noExitRow,
    price: (seat) => ({ amountMinor: seat.exitRow ? 1800 : 0, currency: 'EUR' }),
  });
}

describe('buildSeatViews', () => {
  it('describes every seat of the cabin', () => {
    expect(views().size).toBe(78);
  });

  it('shows the active passenger hold as theirs and other holds as a companion', () => {
    expect(views().get('5A')?.state).toEqual({ kind: 'mine', passenger: AYSE });
    expect(views().get('5B')?.state).toEqual({ kind: 'companion', passenger: CAN });
    expect(views('p2').get('5B')?.state).toEqual({ kind: 'mine', passenger: CAN });
  });

  it('marks taken seats and seats the passenger may not use', () => {
    expect(views().get('3C')?.state).toEqual({ kind: 'occupied' });
    expect(views().get('12C')?.state).toEqual({ kind: 'restricted', reason: 'exit-row-age' });
    expect(views().get('7D')?.state).toEqual({ kind: 'available' });
  });

  it('does not apply passenger rules when nobody is choosing', () => {
    expect(views(null).get('12C')?.state).toEqual({ kind: 'available' });
  });

  it('adds the price of each seat', () => {
    expect(views().get('12C')?.price).toEqual({ amountMinor: 1800, currency: 'EUR' });
  });

  it('allows choosing only available seats', () => {
    const all = views();
    expect(isSelectable(all.get('7D')!)).toBe(true);
    expect(['5A', '5B', '3C', '12C'].map((id) => isSelectable(all.get(id)!))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe('initials', () => {
  it('uses the first letters of first and last name', () => {
    expect(initials(AYSE)).toBe('AY');
    expect(initials(passenger('p3', 'ece'))).toBe('EY');
  });
});
