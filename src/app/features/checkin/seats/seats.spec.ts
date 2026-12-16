import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Subject } from 'rxjs';
import { BrandConfig } from '../../../core/brand/brand-config';
import { ORVENNA, PIKKO } from '../../../core/brand/brands';
import { I18n } from '../../../core/i18n/i18n';
import { createBookings } from '../../../data/mock-backend/fixtures';
import { MockDatabase } from '../../../data/mock-backend/mock-database';
import { SEAT_FEED, SeatFeedMessage } from '../../../data/seat-feed/seat-feed';
import { CheckinStore } from '../checkin-store';
import { provideCheckinTesting } from '../testing';
import { Seats } from './seats';

async function setup(reference: string, brand: BrandConfig = ORVENNA) {
  localStorage.clear();
  const feed = new Subject<SeatFeedMessage>();
  const booking = createBookings(new Date()).find((b) => b.reference === reference)!;
  await render(Seats, {
    providers: [
      provideRouter([]),
      ...provideCheckinTesting(brand),
      { provide: SEAT_FEED, useValue: { watch: () => feed } },
    ],
    configureTestBed: (testBed) => {
      testBed.inject(I18n).setLocale('en');
      testBed.inject(CheckinStore).startSession(booking);
    },
  });
  await screen.findByRole('grid');
  const store = TestBed.inject(CheckinStore);
  const db = TestBed.inject(MockDatabase);
  const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
  const seat = (id: string) => screen.getByRole('button', { name: new RegExp(`^Seat ${id},`) });
  const freeSeat = () =>
    screen.getAllByRole('button', {
      name: /^Seat \d+[A-F], .*, included in your fare, available$/,
    })[0]!;
  const continueButton = () => screen.getByRole('button', { name: 'Continue to review' });
  return { user: userEvent.setup(), feed, store, db, announce, seat, freeSeat, continueButton };
}

describe('Seats', () => {
  it('shows the seat map for the first passenger and explains why continue is blocked', async () => {
    const { continueButton } = await setup('ORV7K2');

    expect(
      screen.getByRole('heading', { name: 'Choosing a seat for Ayşe Yılmaz' }),
    ).toBeInTheDocument();
    expect(continueButton()).toHaveAttribute('aria-disabled', 'true');
    expect(continueButton()).toHaveAccessibleDescription(
      'Choose a seat for Ayşe Yılmaz, Can Yılmaz to continue.',
    );
  });

  it('holds a seat, moves on to the next passenger and adds up the price', async () => {
    const { user, seat, freeSeat } = await setup('ORV7K2');
    const first = freeSeat();
    const firstId = first.getAttribute('data-seat')!;

    await user.click(first);

    expect(
      await screen.findByRole('heading', { name: 'Choosing a seat for Can Yılmaz' }),
    ).toBeInTheDocument();
    expect(seat(firstId)).toHaveAccessibleName(/held for Ayşe Yılmaz$/);
    expect(
      screen.getByRole('timer', { name: `Time left to confirm seat ${firstId}` }),
    ).toBeInTheDocument();

    const legroom = screen.getAllByRole('button', { name: /extra legroom, €25, available$/ })[0]!;
    await user.click(legroom);

    expect(await screen.findByText('€25.00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue to review' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it('keeps children out of exit rows, with the reason on the seat', async () => {
    const { user } = await setup('PKK4LW', PIKKO);

    await user.click(screen.getByRole('button', { name: 'Ece Aydın' }));

    const exitSeats = screen.getAllByRole('button', { name: /exit row/ });
    expect(exitSeats[0]).toHaveAccessibleName(
      /not available: exit row seats need passengers aged 16 or over$/,
    );
    expect(exitSeats[0]).toHaveAttribute('aria-disabled', 'true');
  });

  it('explains a lost race for a seat and keeps focus on the map', async () => {
    const { user, seat, announce } = await setup('ORV9CF');

    await user.click(seat('3C'));

    expect(
      await screen.findByText(
        'Seat 3C was just taken by another passenger. Please choose another seat.',
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('alert').some((a) => a.textContent?.includes('Seat 3C'))).toBe(true);
    expect(seat('3C')).toHaveAccessibleName(/taken$/);
    expect(seat('3C')).toHaveFocus();
    expect(announce).not.toHaveBeenCalledWith('Seat 3C was just taken by another passenger.');
  });

  it('marks seats taken by other passengers as they happen', async () => {
    const { feed, seat, freeSeat } = await setup('ORV7K2');
    const id = freeSeat().getAttribute('data-seat')!;

    feed.next({ type: 'seat', event: { kind: 'taken', seatId: id } });

    await vi.waitFor(() => expect(seat(id)).toHaveAccessibleName(/taken$/));
  });

  it('shows the connection state and offers to reconnect when offline', async () => {
    const { feed, user } = await setup('ORV7K2');

    feed.next({ type: 'status', status: { state: 'reconnecting', attempt: 2, delayMs: 2000 } });
    expect(
      await screen.findByText('Connection lost. Reconnecting in 2 s (attempt 2).'),
    ).toBeInTheDocument();

    feed.next({ type: 'status', status: { state: 'offline' } });
    expect(
      await screen.findByText('Live seat updates are off. The map may be out of date.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reconnect' }));
  });

  it('offers a free random seat on airlines that charge for every seat', async () => {
    const { user, continueButton } = await setup('PKK4LW', PIKKO);
    const rail = screen.getByRole('list', { name: 'Passengers who need a seat' });
    const passengerCount = within(rail).getAllByRole('button').length;

    for (let i = 0; i < passengerCount; i++) {
      await user.click(screen.getByRole('button', { name: 'Skip: get a free random seat' }));
    }

    expect(within(rail).getAllByText('Free random seat')).toHaveLength(passengerCount);
    expect(screen.getByText(/^(TRY|₺)\s?0\.00$/)).toBeInTheDocument();
    expect(continueButton()).not.toHaveAccessibleDescription();
  });

  it('does not offer a random seat when standard seats are free', async () => {
    await setup('ORV7K2');

    expect(screen.queryByRole('button', { name: /free random seat/ })).not.toBeInTheDocument();
  });
});
