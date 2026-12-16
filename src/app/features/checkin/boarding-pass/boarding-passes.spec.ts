import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { I18n } from '../../../core/i18n/i18n';
import { createBookings } from '../../../data/mock-backend/fixtures';
import { CheckinStore } from '../checkin-store';
import { provideCheckinTesting } from '../testing';
import { BoardingPasses } from './boarding-passes';

async function setup() {
  const booking = createBookings(new Date()).find((b) => b.reference === 'ORV3IN')!;
  const [adult, infant] = booking.passengers;
  await render(BoardingPasses, {
    providers: [provideRouter([]), ...provideCheckinTesting()],
    configureTestBed: (testBed) => {
      testBed.inject(I18n).setLocale('en');
      const store = testBed.inject(CheckinStore);
      store.startSession(booking);
      store.completeCheckIn(booking, [
        {
          passengerId: adult!.id,
          seatId: '21C',
          seatAssigned: true,
          sequence: 7,
          boardingGroup: 1,
          gate: 'B11',
          boardingUtc: '2026-12-17T07:30:00.000Z',
          infantId: infant!.id,
        },
      ]);
    },
  });
  return { adult: adult!, infant: infant!, booking };
}

describe('BoardingPasses', () => {
  it('shows one labelled pass per seated passenger with the key details', async () => {
    const { adult, infant } = await setup();

    const pass = screen.getByRole('article', {
      name: `Boarding pass for ${adult.firstName} ${adult.lastName}`,
    });
    const value = (term: string) =>
      within(pass).getByText(term, { selector: 'dt' }).nextElementSibling?.textContent?.trim();

    expect(value('Seat')).toBe('21C');
    expect(value('Gate')).toBe('B11');
    expect(value('Group')).toBe('1');
    expect(
      within(pass).getByText(`With infant ${infant.firstName} ${infant.lastName}`),
    ).toBeInTheDocument();
    expect(within(pass).getByText('Seat assigned by the airline')).toBeInTheDocument();
    expect(within(pass).getByText('ORV3IN OV1980 21C 007')).toBeInTheDocument();
    expect(within(pass).getByText('Demo boarding pass. Not valid for travel.')).toBeInTheDocument();
  });

  it('prints with the browser print dialog', async () => {
    await setup();
    const print = vi
      .spyOn(TestBed.inject(DOCUMENT).defaultView!, 'print')
      .mockImplementation(() => undefined);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Print boarding passes' }));

    expect(print).toHaveBeenCalledOnce();
  });
});
