import { Passenger } from '../models';
import { checkinReadiness, initialSelection, toggleSelection } from './passenger-selection';

function passenger(overrides: Partial<Passenger> & Pick<Passenger, 'id'>): Passenger {
  return {
    firstName: 'Test',
    lastName: 'Person',
    type: 'adult',
    dateOfBirth: '1990-01-01',
    document: { number: 'U1234567', nationality: 'TR', expiryDate: '2030-01-01' },
    checkedIn: false,
    ...overrides,
  };
}

const adult = passenger({ id: 'adult' });
const infant = passenger({ id: 'infant', type: 'infant', accompanyingAdultId: 'adult' });
const other = passenger({ id: 'other' });
const done = passenger({ id: 'done', checkedIn: true });
const party = [adult, infant, other, done];

describe('passenger selection rules', () => {
  it('selects everyone who has not checked in yet', () => {
    expect([...initialSelection(party)]).toEqual(['adult', 'infant', 'other']);
  });

  it('deselecting an adult also deselects their infant', () => {
    const next = toggleSelection(party, new Set(['adult', 'infant', 'other']), 'adult');
    expect([...next]).toEqual(['other']);
  });

  it('selecting an infant also selects their adult', () => {
    const next = toggleSelection(party, new Set(['other']), 'infant');
    expect(next).toEqual(new Set(['other', 'infant', 'adult']));
  });

  it('ignores passengers who already checked in and unknown ids', () => {
    const selection = new Set(['other']);
    expect(toggleSelection(party, selection, 'done')).toBe(selection);
    expect(toggleSelection(party, selection, 'nobody')).toBe(selection);
  });

  it('does not mutate the previous selection', () => {
    const selection = new Set(['other']);
    toggleSelection(party, selection, 'other');
    expect([...selection]).toEqual(['other']);
  });
});

describe('check-in readiness', () => {
  it('needs at least one selected passenger', () => {
    expect(checkinReadiness(party, new Set())).toEqual({ ready: false, reason: 'none-selected' });
  });

  it('lists selected passengers without document details', () => {
    const missing = passenger({ id: 'missing', document: null });
    expect(checkinReadiness([adult, missing], new Set(['adult', 'missing']))).toEqual({
      ready: false,
      reason: 'details-missing',
      passengerIds: ['missing'],
    });
  });

  it('ignores missing details of passengers who are not selected', () => {
    const missing = passenger({ id: 'missing', document: null });
    expect(checkinReadiness([adult, missing], new Set(['adult']))).toEqual({ ready: true });
  });
});
