import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { I18n } from '../../../core/i18n/i18n';
import { createBookings } from '../../../data/mock-backend/fixtures';
import { CheckinStore } from '../checkin-store';
import { provideCheckinTesting } from '../testing';
import { Passengers } from './passengers';

async function renderWithBooking(reference: string) {
  localStorage.clear();
  const booking = createBookings(new Date('2026-12-16T12:00:00Z')).find(
    (b) => b.reference === reference,
  );
  if (!booking) throw new Error(`No fixture ${reference}`);

  await render(Passengers, {
    providers: [provideRouter([]), ...provideCheckinTesting()],
    configureTestBed: (testBed) => {
      testBed.inject(I18n).setLocale('en');
      testBed.inject(CheckinStore).startSession(booking);
    },
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const continueButton = () => screen.getByRole('button', { name: 'Continue to seats' });
  return { user: userEvent.setup(), navigate, continueButton };
}

describe('Passengers', () => {
  it('lists passengers with selection, type and detail status', async () => {
    await renderWithBooking('ORV7K2');

    const list = screen.getByRole('list', { name: 'Passengers on booking ORV7K2' });
    const items = within(list).getAllByRole('listitem');

    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByRole('checkbox', { name: 'Ayşe Yılmaz' })).toBeChecked();
    expect(items[0]).toHaveTextContent('Details complete');
    expect(
      within(items[1]!).getByRole('checkbox', { name: 'Can Yılmaz' }),
    ).toHaveAccessibleDescription(/Passport details missing/);
  });

  it('shows the flight with local departure time of the origin airport', async () => {
    await renderWithBooking('ORV7K2');

    expect(
      screen.getByRole('region', { name: 'Flight OV 218 from Istanbul to Amsterdam' }),
    ).toHaveTextContent('Istanbul, local time');
  });

  it('asks for missing details before continuing and explains why', async () => {
    const { user, navigate, continueButton } = await renderWithBooking('ORV7K2');

    expect(
      screen.getByRole('form', { name: 'Passport details for Can Yılmaz' }),
    ).toBeInTheDocument();
    expect(continueButton()).toHaveAttribute('aria-disabled', 'true');
    expect(continueButton()).toHaveAccessibleDescription(
      'Complete passport details for Can Yılmaz to continue.',
    );

    await user.click(continueButton());
    expect(navigate).not.toHaveBeenCalled();
  });

  it('continues to seats after deselecting the passenger with missing details', async () => {
    const { user, navigate, continueButton } = await renderWithBooking('ORV7K2');

    await user.click(screen.getByRole('checkbox', { name: 'Can Yılmaz' }));

    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(continueButton()).toHaveAttribute('aria-disabled', 'false');
    await user.click(continueButton());
    expect(navigate.mock.calls[0]?.[0]).toEqual(['../seats']);
  });

  it('requires at least one passenger', async () => {
    const { user, continueButton } = await renderWithBooking('ORV7K2');

    await user.click(screen.getByRole('checkbox', { name: 'Ayşe Yılmaz' }));
    await user.click(screen.getByRole('checkbox', { name: 'Can Yılmaz' }));

    expect(continueButton()).toHaveAccessibleDescription(
      'Select at least one passenger to continue.',
    );
  });

  it('keeps an infant together with their adult', async () => {
    const { user } = await renderWithBooking('ORV3IN');

    await user.click(screen.getByRole('checkbox', { name: 'Elif Demir' }));
    expect(screen.getByRole('checkbox', { name: 'Deniz Demir' })).not.toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Deniz Demir' }));
    expect(screen.getByRole('checkbox', { name: 'Elif Demir' })).toBeChecked();
    expect(screen.getByText(/Travels with Elif Demir/)).toBeInTheDocument();
  });

  it('marks the passenger complete, announces it and keeps focus after saving details', async () => {
    const { user, continueButton } = await renderWithBooking('ORV7K2');

    await user.type(screen.getByLabelText('Passport number'), 'U7654321');
    await user.selectOptions(screen.getByLabelText('Nationality'), 'TR');
    await user.type(screen.getByLabelText('Expiry date'), '2031-06-30');
    await user.click(screen.getByRole('button', { name: 'Save details' }));

    const checkbox = await screen.findByRole('checkbox', { name: 'Can Yılmaz' });
    await vi.waitFor(() => expect(checkbox).toHaveFocus());
    expect(checkbox).toHaveAccessibleDescription(/Details complete/);
    expect(continueButton()).toHaveAttribute('aria-disabled', 'false');
    // LiveAnnouncer writes into its live region after a short delay.
    await vi.waitFor(() =>
      expect(document.querySelector('.cdk-live-announcer-element')).toHaveTextContent(
        'Passport details saved for Can Yılmaz.',
      ),
    );
  });

  it('shows an empty state when everyone is already checked in', async () => {
    await renderWithBooking('PKK0DN');

    expect(screen.getByRole('status')).toHaveTextContent(
      'Everyone on this booking is already checked in.',
    );
    expect(screen.getByRole('link', { name: 'Find another booking' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });
});
