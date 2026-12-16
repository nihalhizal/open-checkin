import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { I18n } from '../../../../core/i18n/i18n';
import { Passenger, Seat, SeatHold } from '../../../../domain/models';
import { buildCabin } from '../../../../domain/rules/cabin';
import { EligibilityResult, buildSeatViews } from '../seat-view';
import { SeatMap } from './seat-map';

const cabin = buildCabin({
  firstRow: 1,
  lastRow: 13,
  columns: ['A', 'B', 'C', 'D', 'E', 'F'],
  aisleAfter: ['C'],
  exitRows: [12],
  extraLegroomRows: [1],
  overWingRows: { from: 10, to: 13 },
});

const AYSE: Passenger = {
  id: 'p1',
  firstName: 'Ayşe',
  lastName: 'Yılmaz',
  type: 'adult',
  dateOfBirth: '1988-04-12',
  document: null,
  checkedIn: false,
};
const CAN: Passenger = { ...AYSE, id: 'p2', firstName: 'Can' };

/** As if a 12-year-old were choosing, but only for 12F to keep the other names simple. */
const restrict12F = (seat: Seat): EligibilityResult =>
  seat.id === '12F' ? { eligible: false, reason: 'exit-row-age' } : { eligible: true };

async function setup(holds: SeatHold[] = []) {
  localStorage.clear();
  const seatChosen = vi.fn<(seatId: string) => void>();
  const views = buildSeatViews({
    cabin,
    occupiedSeatIds: new Set(['1A', '3B']),
    holds,
    passengers: [AYSE, CAN],
    activePassengerId: 'p1',
    eligibility: restrict12F,
    price: (seat) => ({ amountMinor: seat.extraLegroom ? 1800 : 0, currency: 'EUR' }),
  });
  await render(SeatMap, {
    inputs: { cabin, views, flightNumber: 'OV 218' },
    on: { seatChosen },
    configureTestBed: (testBed) => testBed.inject(I18n).setLocale('en'),
  });
  const seat = (id: string) => screen.getByRole('button', { name: new RegExp(`^Seat ${id},`) });
  return { user: userEvent.setup(), seatChosen, seat };
}

describe('SeatMap', () => {
  it('is a labelled grid with column and row headers', async () => {
    await setup();

    const grid = screen.getByRole('grid', { name: 'Seat map, flight OV 218' });
    const columns = within(grid)
      .getAllByRole('columnheader')
      .map((h) => h.textContent?.trim());
    expect(columns).toEqual(['A', 'B', 'C', 'Row', 'D', 'E', 'F']);
    expect(within(grid).getByRole('rowheader', { name: '12 Exit' })).toBeInTheDocument();
    expect(grid).toHaveAccessibleDescription(/Use the arrow keys/);
  });

  it('names each seat with everything a sighted user can see', async () => {
    const { seat } = await setup([
      { seatId: '5A', passengerId: 'p2', expiresAtUtc: '2026-12-16T12:03:00Z' },
    ]);

    expect(seat('12C')).toHaveAccessibleName(
      'Seat 12C, aisle, exit row, extra legroom, €18, available',
    );
    expect(seat('1A')).toHaveAccessibleName('Seat 1A, window, extra legroom, €18, taken');
    expect(seat('7B')).toHaveAccessibleName('Seat 7B, middle, included in your fare, available');
    expect(seat('5A')).toHaveAccessibleName(
      'Seat 5A, window, included in your fare, held for Can Yılmaz',
    );
  });

  it('keeps unavailable seats focusable but disabled, with the reason in the name', async () => {
    const { user, seat, seatChosen } = await setup();

    expect(seat('12F')).toHaveAccessibleName(
      'Seat 12F, window, exit row, extra legroom, €18, not available: exit row seats need passengers aged 16 or over',
    );
    expect(seat('12F')).toHaveAttribute('aria-disabled', 'true');
    expect(seat('3B')).toHaveAttribute('aria-disabled', 'true');

    await user.click(seat('3B'));
    await user.click(seat('12F'));
    expect(seatChosen).not.toHaveBeenCalled();
  });

  it('puts one seat in the tab order: the first free one', async () => {
    const { user, seat } = await setup();

    const tabbable = screen.getAllByRole('button').filter((b) => b.tabIndex === 0);
    expect(tabbable).toEqual([seat('1B')]);

    await user.tab();
    expect(seat('1B')).toHaveFocus();
  });

  it('starts on the seat already chosen for the passenger', async () => {
    const { user, seat } = await setup([
      { seatId: '7D', passengerId: 'p1', expiresAtUtc: '2026-12-16T12:03:00Z' },
    ]);

    await user.tab();

    expect(seat('7D')).toHaveFocus();
    expect(seat('7D')).toHaveAccessibleName(/chosen for Ayşe Yılmaz$/);
    expect(seat('7D').closest('td')).toHaveAttribute('aria-selected', 'true');
  });

  it('moves with arrow keys across the aisle and with Home and End', async () => {
    const { user, seat } = await setup();
    await user.click(seat('7C'));

    await user.keyboard('{ArrowRight}');
    expect(seat('7D')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(seat('8D')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(seat('8A')).toHaveFocus();
    await user.keyboard('{End}');
    expect(seat('8F')).toHaveFocus();

    // Tab leaves the grid, and coming back returns to the last seat.
    expect(screen.getAllByRole('button').filter((b) => b.tabIndex === 0)).toEqual([seat('8F')]);
  });

  it('chooses a free seat with a click, Enter or Space', async () => {
    const { user, seat, seatChosen } = await setup();

    await user.click(seat('7C'));
    await user.keyboard('{ArrowRight}{Enter}');
    await user.keyboard('{ArrowRight} ');

    expect(seatChosen.mock.calls).toEqual([['7C'], ['7D'], ['7E']]);
  });
});
