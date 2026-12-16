import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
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
}

describe('Passengers', () => {
  it('lists every passenger with type and whether details are missing', async () => {
    await renderWithBooking('ORV7K2');

    const list = screen.getByRole('list', { name: 'Passengers on booking ORV7K2' });
    const items = within(list).getAllByRole('listitem');

    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Ayşe Yılmaz');
    expect(items[0]).toHaveTextContent('Details complete');
    expect(items[1]).toHaveTextContent('Can Yılmaz');
    expect(items[1]).toHaveTextContent('Passport details missing');
  });

  it('shows the flight with local departure time of the origin airport', async () => {
    await renderWithBooking('ORV7K2');

    expect(
      screen.getByRole('region', { name: 'Flight OV 218 from Istanbul to Amsterdam' }),
    ).toHaveTextContent('Istanbul, local time');
  });

  it('shows an empty state when everyone is already checked in', async () => {
    await renderWithBooking('PKK0DN');

    expect(screen.getByRole('status')).toHaveTextContent(
      'Everyone on this booking is already checked in.',
    );
    expect(screen.getByRole('link', { name: 'Find another booking' })).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});
