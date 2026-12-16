import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { firstValueFrom } from 'rxjs';
import { BrandConfig } from '../../../core/brand/brand-config';
import { ORVENNA, PIKKO } from '../../../core/brand/brands';
import { I18n } from '../../../core/i18n/i18n';
import { BookingApi } from '../../../data/booking-api';
import { createBookings } from '../../../data/mock-backend/fixtures';
import { HOLD_DURATION_MS } from '../../../domain/rules/seat-hold';
import { CheckinStore } from '../checkin-store';
import { provideCheckinTesting } from '../testing';
import { Review } from './review';

async function setup(reference: string, brand: BrandConfig = ORVENNA) {
  const booking = createBookings(new Date()).find((b) => b.reference === reference)!;
  await render(Review, {
    providers: [provideRouter([]), ...provideCheckinTesting(brand)],
    configureTestBed: (testBed) => {
      testBed.inject(I18n).setLocale('en');
      testBed.inject(CheckinStore).startSession(booking);
    },
  });
  const store = TestBed.inject(CheckinStore);
  const api = TestBed.inject(BookingApi);
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  return { user: userEvent.setup(), store, api, navigate };
}

const submitButton = () => screen.getByRole('button', { name: 'Check in' });
const declaration = () => screen.getByRole('checkbox', { name: /dangerous goods/ });

describe('Review', () => {
  it('lists each passenger with their seat, price and total', async () => {
    const { store, api } = await setup('ORV9CF');
    const hold = await firstValueFrom(api.holdSeat('ORV9CF', 'p1', '2A'));
    store.setHold(hold, { amountMinor: 2500, currency: 'EUR' });

    expect(await screen.findByText('Seat 2A')).toBeInTheDocument();
    expect(screen.getAllByText('€25.00')).toHaveLength(2);
    expect(screen.getByRole('timer', { name: 'Time left to confirm seat 2A' })).toBeInTheDocument();
  });

  it('asks for the dangerous goods statement before checking in', async () => {
    const { user, store, api, navigate } = await setup('ORV9CF');
    store.setHold(await firstValueFrom(api.holdSeat('ORV9CF', 'p1', '2A')), {
      amountMinor: 2500,
      currency: 'EUR',
    });

    await user.click(submitButton());

    expect(
      await screen.findByText('Confirm the dangerous goods statement to check in.'),
    ).toBeInTheDocument();
    expect(declaration()).toHaveFocus();
    expect(declaration()).toHaveAttribute('aria-invalid', 'true');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('checks in and moves on to the boarding pass', async () => {
    const { user, store, api, navigate } = await setup('ORV9CF');
    store.setHold(await firstValueFrom(api.holdSeat('ORV9CF', 'p1', '2A')), {
      amountMinor: 2500,
      currency: 'EUR',
    });

    await user.click(declaration());
    await user.click(submitButton());

    await vi.waitFor(() => expect(store.checkedIn()).toBe(true));
    expect(store.boardingPasses()[0]).toMatchObject({ passengerId: 'p1', seatId: '2A' });
    expect(navigate).toHaveBeenCalledWith(['../boarding-pass'], expect.anything());
  });

  it('asks for a new seat when the server says the hold ran out', async () => {
    const { user, store } = await setup('ORV9CF');
    // The client still believes in a hold the server never had (or already dropped).
    store.setHold(
      {
        seatId: '2A',
        passengerId: 'p1',
        expiresAtUtc: new Date(Date.now() + HOLD_DURATION_MS).toISOString(),
      },
      { amountMinor: 2500, currency: 'EUR' },
    );

    await user.click(declaration());
    await user.click(submitButton());

    expect(
      await screen.findByText(
        'The seat hold ran out for Emre Kaya. Choose a seat again to check in.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Choose seats again' })).toBeInTheDocument();
    expect(submitButton()).toHaveAttribute('aria-disabled', 'true');
    expect(store.checkedIn()).toBe(false);
  });

  it('shows free random seats and the payment note for low-cost airlines', async () => {
    const { store } = await setup('PKK4LW', PIKKO);
    store.toggle('p3');
    store.chooseRandomSeat('p1');
    store.chooseRandomSeat('p2');

    expect(await screen.findAllByText('Free seat, assigned at check-in')).toHaveLength(2);
    expect(
      screen.getByText('Demo: seat fees are shown for information only. No payment is taken.'),
    ).toBeInTheDocument();
  });
});
