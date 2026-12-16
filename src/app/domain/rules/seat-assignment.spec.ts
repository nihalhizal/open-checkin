import { Passenger } from '../models';
import {
  SeatChoice,
  SeatChoices,
  choicePrices,
  hasLapInfant,
  nextPassengerWithoutSeat,
  passengersNeedingSeats,
  passengersWithoutSeat,
} from './seat-assignment';

const passenger = (id: string, overrides: Partial<Passenger> = {}): Passenger => ({
  id,
  firstName: id,
  lastName: 'Demir',
  type: 'adult',
  dateOfBirth: '1990-01-01',
  document: null,
  checkedIn: false,
  ...overrides,
});

const ADULT = passenger('p1');
const INFANT = passenger('p2', { type: 'infant', accompanyingAdultId: 'p1' });
const CHILD = passenger('p3', { type: 'child' });
const OTHER = passenger('p4');

const hold = (seatId: string, passengerId: string): SeatChoice => ({
  kind: 'seat',
  hold: { seatId, passengerId, expiresAtUtc: '2026-12-16T12:03:00Z' },
  price: { amountMinor: 0, currency: 'EUR' },
});

describe('passengersNeedingSeats', () => {
  it('leaves out infants, who sit on a lap', () => {
    expect(passengersNeedingSeats([ADULT, INFANT, CHILD])).toEqual([ADULT, CHILD]);
  });
});

describe('hasLapInfant', () => {
  it('finds the adult an infant travels with', () => {
    expect(hasLapInfant('p1', [ADULT, INFANT])).toBe(true);
    expect(hasLapInfant('p4', [ADULT, INFANT, OTHER])).toBe(false);
  });

  it('ignores infants who are not checking in now', () => {
    expect(hasLapInfant('p1', [ADULT])).toBe(false);
  });
});

describe('passengersWithoutSeat', () => {
  it('lists passengers with neither a held seat nor a random seat', () => {
    const choices: SeatChoices = new Map([
      ['p1', hold('4A', 'p1')],
      ['p3', { kind: 'random' }],
    ]);
    expect(passengersWithoutSeat([ADULT, CHILD, OTHER], choices)).toEqual([OTHER]);
  });
});

describe('nextPassengerWithoutSeat', () => {
  const people = [ADULT, CHILD, OTHER];

  it('moves to the next passenger without a seat', () => {
    const choices: SeatChoices = new Map([['p1', hold('4A', 'p1')]]);
    expect(nextPassengerWithoutSeat(people, choices, 'p1')).toBe('p3');
  });

  it('wraps around to earlier passengers', () => {
    const choices: SeatChoices = new Map([['p4', hold('4A', 'p4')]]);
    expect(nextPassengerWithoutSeat(people, choices, 'p4')).toBe('p1');
  });

  it('starts at the beginning when nobody is active', () => {
    expect(nextPassengerWithoutSeat(people, new Map(), null)).toBe('p1');
  });

  it('returns null when everyone has a seat', () => {
    const choices: SeatChoices = new Map(people.map((p) => [p.id, { kind: 'random' as const }]));
    expect(nextPassengerWithoutSeat(people, choices, 'p1')).toBeNull();
  });
});

describe('choicePrices', () => {
  it('lists the price of chosen seats and nothing for random seats', () => {
    const paid: SeatChoice = {
      kind: 'seat',
      hold: { seatId: '2A', passengerId: 'p1', expiresAtUtc: '2026-12-16T12:03:00Z' },
      price: { amountMinor: 2500, currency: 'EUR' },
    };
    const choices = new Map<string, SeatChoice>([
      ['p1', paid],
      ['p3', { kind: 'random' }],
    ]);
    expect(choicePrices(choices)).toEqual([{ amountMinor: 2500, currency: 'EUR' }]);
  });
});
