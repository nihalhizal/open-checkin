import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { I18n } from '../../../core/i18n/i18n';
import { CheckinStore } from '../checkin-store';
import { provideCheckinTesting } from '../testing';
import { FindBooking } from './find-booking';

async function setup() {
  localStorage.clear();
  const user = userEvent.setup();
  await render(FindBooking, {
    providers: [provideRouter([]), ...provideCheckinTesting()],
  });
  TestBed.inject(I18n).setLocale('en');
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

  const fill = async (reference: string, lastName: string) => {
    if (reference) await user.type(screen.getByLabelText('Booking reference'), reference);
    if (lastName) await user.type(screen.getByLabelText('Last name'), lastName);
  };
  const submit = () => user.click(screen.getByRole('button', { name: 'Find my booking' }));

  return { user, navigate, fill, submit };
}

describe('FindBooking', () => {
  it('shows field errors and focuses the first invalid field on an empty submit', async () => {
    const { submit } = await setup();

    await submit();

    expect(screen.getByText('Enter your booking reference.')).toBeInTheDocument();
    expect(screen.getByText('Enter your last name.')).toBeInTheDocument();
    expect(screen.getByLabelText('Booking reference')).toHaveFocus();
    expect(screen.getByLabelText('Booking reference')).toHaveAttribute('aria-invalid', 'true');
  });

  it('explains the booking reference format', async () => {
    const { fill, submit } = await setup();

    await fill('ORV7', 'Yılmaz');
    await submit();

    expect(screen.getByText('A booking reference has 6 letters or numbers.')).toBeInTheDocument();
  });

  it('starts the session and goes to passengers when the booking is found', async () => {
    const { fill, submit, navigate } = await setup();

    await fill('orv7k2', 'yilmaz');
    await submit();

    expect(await screen.findByRole('button', { name: /Searching/ })).toBeDisabled();
    await vi.waitFor(() => expect(navigate).toHaveBeenCalled());
    expect(navigate.mock.calls[0]?.[0]).toEqual(['../passengers']);
    expect(TestBed.inject(CheckinStore).booking()?.reference).toBe('ORV7K2');
  });

  it('shows a focused alert without retry when no booking matches', async () => {
    const { fill, submit, navigate } = await setup();

    await fill('ORV7K2', 'Kaya');
    await submit();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('We could not find a booking');
    await vi.waitFor(() => expect(alert).toHaveFocus());
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('offers a retry after a server error', async () => {
    const { fill, submit, user } = await setup();

    await fill('ERR500', 'Test');
    await submit();
    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('fills the form from a demo booking', async () => {
    const { user } = await setup();

    await user.click(screen.getByRole('button', { name: /ORV3IN/ }));

    expect(screen.getByLabelText('Booking reference')).toHaveValue('ORV3IN');
    expect(screen.getByLabelText('Last name')).toHaveValue('Demir');
  });

  it('switches language at runtime', async () => {
    await setup();

    TestBed.inject(I18n).setLocale('tr');

    expect(await screen.findByRole('button', { name: 'Rezervasyonumu bul' })).toBeInTheDocument();
    expect(screen.getByLabelText('Rezervasyon kodu')).toBeInTheDocument();
  });
});
