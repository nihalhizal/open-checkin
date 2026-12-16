import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { I18n } from '../../../../core/i18n/i18n';
import { createBookings } from '../../../../data/mock-backend/fixtures';
import { MockDatabase } from '../../../../data/mock-backend/mock-database';
import { Passenger } from '../../../../domain/models';
import { provideCheckinTesting } from '../../testing';
import { PassengerDetailsForm } from './passenger-details-form';

const booking = createBookings(new Date()).find((b) => b.reference === 'ORV7K2')!;
const can = booking.passengers[1]!;
const departureDay = booking.flight.departureUtc.slice(0, 10);

async function setup() {
  localStorage.clear();
  const user = userEvent.setup();
  const saved = vi.fn<(passenger: Passenger) => void>();
  await render(PassengerDetailsForm, {
    providers: [...provideCheckinTesting()],
    inputs: { passenger: can, bookingReference: booking.reference, flight: booking.flight },
    on: { saved },
    configureTestBed: (testBed) => testBed.inject(I18n).setLocale('en'),
  });

  const fillValid = async (expiryDate = '2031-06-30') => {
    await user.type(screen.getByLabelText('Passport number'), 'u 765 4321');
    await user.selectOptions(screen.getByLabelText('Nationality'), 'TR');
    await user.type(screen.getByLabelText('Expiry date'), expiryDate);
  };
  const save = () => user.click(screen.getByRole('button', { name: 'Save details' }));

  return { user, saved, fillValid, save };
}

describe('PassengerDetailsForm', () => {
  it('is labelled with the passenger name', async () => {
    await setup();
    expect(
      screen.getByRole('form', { name: 'Passport details for Can Yılmaz' }),
    ).toBeInTheDocument();
  });

  it('shows every missing field and focuses the first one', async () => {
    const { save, saved } = await setup();

    await save();

    expect(screen.getByText('Enter the passport number.')).toBeInTheDocument();
    expect(screen.getByText('Select the nationality.')).toBeInTheDocument();
    expect(screen.getByText('Enter the expiry date.')).toBeInTheDocument();
    expect(screen.getByLabelText('Passport number')).toHaveFocus();
    expect(saved).not.toHaveBeenCalled();
  });

  it('rejects a passport that expires before departure using the domain rule', async () => {
    const { fillValid, save, saved } = await setup();

    await fillValid('2020-01-01');
    await save();

    expect(screen.getByText(/This passport expires before your flight/)).toBeInTheDocument();
    expect(screen.getByLabelText('Expiry date')).toHaveFocus();
    expect(saved).not.toHaveBeenCalled();
  });

  it('accepts a passport that expires on the departure day', async () => {
    const { fillValid, save, saved } = await setup();

    await fillValid(departureDay);
    await save();

    await vi.waitFor(() => expect(saved).toHaveBeenCalled());
  });

  it('saves normalized details and emits the updated passenger', async () => {
    const { fillValid, save, saved } = await setup();

    await fillValid();
    await save();

    await vi.waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(saved.mock.calls[0]?.[0].document).toEqual({
      number: 'U7654321',
      nationality: 'TR',
      expiryDate: '2031-06-30',
    });
  });

  it('shows a server validation error on the matching field', async () => {
    const { fillValid, save, saved } = await setup();
    // Simulate a server that knows a different departure date than the client.
    const db = TestBed.inject(MockDatabase);
    vi.spyOn(db, 'findBooking').mockReturnValue({
      ...booking,
      flight: { ...booking.flight, departureUtc: '2040-01-01T10:00:00.000Z' },
    });

    await fillValid();
    await save();

    expect(await screen.findByText(/This passport expires before your flight/)).toBeInTheDocument();
    expect(saved).not.toHaveBeenCalled();
  });

  it('shows a generic error when saving fails for another reason', async () => {
    const { fillValid, save, saved } = await setup();
    vi.spyOn(TestBed.inject(MockDatabase), 'findBooking').mockImplementation(() => {
      throw new Error('database down');
    });

    await fillValid();
    await save().catch(() => undefined);

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(saved).not.toHaveBeenCalled();
  });
});
