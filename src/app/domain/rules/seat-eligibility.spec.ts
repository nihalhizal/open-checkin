import { Passenger, Seat } from '../models';
import { EligibilityInput, ageOnDate, checkSeatEligibility } from './seat-eligibility';

const DEPARTURE = '2026-12-16T09:30:00Z';

function passenger(overrides: Partial<Passenger> = {}): Passenger {
  return {
    id: 'p1',
    firstName: 'Ayşe',
    lastName: 'Yılmaz',
    type: 'adult',
    dateOfBirth: '1990-05-10',
    document: null,
    checkedIn: false,
    ...overrides,
  };
}

function seat(overrides: Partial<Seat> = {}): Seat {
  return {
    id: '20C',
    row: 20,
    column: 'C',
    position: 'aisle',
    extraLegroom: false,
    exitRow: false,
    ...overrides,
  };
}

const STANDARD = seat();
const EXTRA_LEGROOM = seat({ id: '1C', row: 1, extraLegroom: true });
const EXIT = seat({ id: '12C', row: 12, extraLegroom: true, exitRow: true });

function check(overrides: Partial<EligibilityInput>) {
  return checkSeatEligibility({
    passenger: passenger(),
    seat: STANDARD,
    departureUtc: DEPARTURE,
    travelsWithInfant: false,
    ...overrides,
  });
}

describe('ageOnDate', () => {
  it('counts full years', () => {
    expect(ageOnDate('1990-05-10', '2026-12-16')).toBe(36);
  });

  it('does not count a birthday that has not happened yet this year', () => {
    expect(ageOnDate('2010-12-17', '2026-12-16')).toBe(15);
    expect(ageOnDate('2010-12-16', '2026-12-16')).toBe(16);
  });

  it('accepts an ISO instant and uses its UTC date', () => {
    expect(ageOnDate('2010-12-16', '2026-12-16T05:30:00Z')).toBe(16);
  });

  it('treats a 29 February birthday as 1 March in other years', () => {
    expect(ageOnDate('2008-02-29', '2026-02-28')).toBe(17);
    expect(ageOnDate('2008-02-29', '2026-03-01')).toBe(18);
  });

  it('works for babies younger than one year', () => {
    expect(ageOnDate('2026-06-01', '2026-12-16')).toBe(0);
  });

  it('rejects dates that are not ISO dates', () => {
    expect(() => ageOnDate('16/12/2010', '2026-12-16')).toThrow(/ISO date/);
  });
});

describe('checkSeatEligibility', () => {
  it('lets an adult sit anywhere, including the exit row', () => {
    expect(check({ seat: STANDARD })).toEqual({ eligible: true });
    expect(check({ seat: EXTRA_LEGROOM })).toEqual({ eligible: true });
    expect(check({ seat: EXIT })).toEqual({ eligible: true });
  });

  it('never gives an infant a seat of their own', () => {
    const infant = passenger({ type: 'infant', dateOfBirth: '2026-01-15' });

    expect(check({ passenger: infant, seat: STANDARD })).toEqual({
      eligible: false,
      reason: 'infant-has-no-seat',
    });
    expect(check({ passenger: infant, seat: EXIT })).toEqual({
      eligible: false,
      reason: 'infant-has-no-seat',
    });
  });

  it('keeps passengers under 16 out of exit rows but allows extra legroom rows', () => {
    const child = passenger({ type: 'child', dateOfBirth: '2016-03-02' });

    expect(check({ passenger: child, seat: EXIT })).toEqual({
      eligible: false,
      reason: 'exit-row-age',
    });
    expect(check({ passenger: child, seat: EXTRA_LEGROOM })).toEqual({ eligible: true });
  });

  it('uses the age, not the passenger type, for the exit row', () => {
    // Airlines count 12+ as adults, but a 15-year-old still cannot sit in an exit row.
    const teen = passenger({ type: 'adult', dateOfBirth: '2011-01-20' });

    expect(check({ passenger: teen, seat: EXIT })).toEqual({
      eligible: false,
      reason: 'exit-row-age',
    });
  });

  it('allows the exit row on the day of the 16th birthday', () => {
    const birthdayToday = passenger({ dateOfBirth: '2010-12-16' });

    expect(check({ passenger: birthdayToday, seat: EXIT })).toEqual({ eligible: true });
  });

  it('uses the UTC departure date, not the local one', () => {
    // 23:30 UTC on the 16th is already the 17th in Istanbul, but the rule uses UTC.
    const turnsSixteenOnThe17th = passenger({ dateOfBirth: '2010-12-17' });

    expect(
      check({
        passenger: turnsSixteenOnThe17th,
        seat: EXIT,
        departureUtc: '2026-12-16T23:30:00Z',
      }),
    ).toEqual({ eligible: false, reason: 'exit-row-age' });
  });

  it('keeps an adult with an infant on their lap out of the exit row only', () => {
    expect(check({ travelsWithInfant: true, seat: EXIT })).toEqual({
      eligible: false,
      reason: 'exit-row-with-infant',
    });
    expect(check({ travelsWithInfant: true, seat: STANDARD })).toEqual({ eligible: true });
  });

  it('reports the age rule before the infant rule', () => {
    const youngParent = passenger({ dateOfBirth: '2011-06-01' });

    expect(check({ passenger: youngParent, travelsWithInfant: true, seat: EXIT })).toEqual({
      eligible: false,
      reason: 'exit-row-age',
    });
  });
});
