import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { createBookings } from '../../data/mock-backend/fixtures';
import {
  requireBooking,
  requireCheckedIn,
  requireReadyForSeats,
  requireSeatsChosen,
} from './checkin-guards';
import { CheckinStore } from './checkin-store';

@Component({ template: 'page' })
class Page {}

async function setup() {
  TestBed.configureTestingModule({
    providers: [
      CheckinStore,
      provideRouter([
        {
          path: 'orvenna',
          children: [
            { path: 'find', component: Page },
            { path: 'passengers', component: Page, canActivate: [requireBooking] },
          ],
        },
      ]),
    ],
  });
  return {
    harness: await RouterTestingHarness.create(),
    router: TestBed.inject(Router),
    store: TestBed.inject(CheckinStore),
  };
}

describe('requireBooking', () => {
  it('sends deep links without a booking back to find booking of the same airline', async () => {
    const { harness, router } = await setup();

    await harness.navigateByUrl('/orvenna/passengers');

    expect(router.url).toBe('/orvenna/find');
  });

  it('lets the user in once a booking is loaded', async () => {
    const { harness, router, store } = await setup();
    const [booking] = createBookings(new Date());
    store.startSession(booking!);

    await harness.navigateByUrl('/orvenna/passengers');

    expect(router.url).toBe('/orvenna/passengers');
  });
});

describe('requireReadyForSeats', () => {
  async function setupSeats() {
    TestBed.configureTestingModule({
      providers: [
        CheckinStore,
        provideRouter([
          {
            path: 'pikko',
            children: [
              { path: 'find', component: Page },
              { path: 'passengers', component: Page },
              { path: 'seats', component: Page, canActivate: [requireReadyForSeats] },
            ],
          },
        ]),
      ],
    });
    return {
      harness: await RouterTestingHarness.create(),
      router: TestBed.inject(Router),
      store: TestBed.inject(CheckinStore),
    };
  }

  it('sends the user to find booking when there is no booking', async () => {
    const { harness, router } = await setupSeats();
    await harness.navigateByUrl('/pikko/seats');
    expect(router.url).toBe('/pikko/find');
  });

  it('sends the user back to passengers while details are missing', async () => {
    const { harness, router, store } = await setupSeats();
    store.startSession(createBookings(new Date()).find((b) => b.reference === 'PKK4LW')!);

    await harness.navigateByUrl('/pikko/seats');

    expect(router.url).toBe('/pikko/passengers');
  });

  it('allows seats once every selected passenger is complete', async () => {
    const { harness, router, store } = await setupSeats();
    store.startSession(createBookings(new Date()).find((b) => b.reference === 'PKK4LW')!);
    store.toggle('p3');

    await harness.navigateByUrl('/pikko/seats');

    expect(router.url).toBe('/pikko/seats');
  });
});

describe('requireSeatsChosen', () => {
  async function navigateToReview(setup: (store: CheckinStore) => void) {
    TestBed.configureTestingModule({
      providers: [
        CheckinStore,
        provideRouter([
          {
            path: 'orvenna',
            children: [
              { path: 'find', component: Page },
              { path: 'passengers', component: Page },
              { path: 'seats', component: Page },
              { path: 'review', component: Page, canActivate: [requireSeatsChosen] },
            ],
          },
        ]),
      ],
    });
    setup(TestBed.inject(CheckinStore));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/orvenna/review');
    return TestBed.inject(Router).url;
  }

  const booking = (reference: string) =>
    createBookings(new Date()).find((b) => b.reference === reference)!;

  it('sends passengers without a seat back to seat selection', async () => {
    expect(await navigateToReview((store) => store.startSession(booking('ORV9CF')))).toBe(
      '/orvenna/seats',
    );
  });

  it('lets everyone with a seat through', async () => {
    const url = await navigateToReview((store) => {
      store.startSession(booking('ORV9CF'));
      store.chooseRandomSeat('p1');
    });
    expect(url).toBe('/orvenna/review');
  });
});

describe('after check-in', () => {
  async function navigate(url: string, checkedIn: boolean) {
    TestBed.configureTestingModule({
      providers: [
        CheckinStore,
        provideRouter([
          {
            path: 'orvenna',
            children: [
              { path: 'find', component: Page },
              { path: 'passengers', component: Page },
              { path: 'seats', component: Page, canActivate: [requireReadyForSeats] },
              { path: 'review', component: Page, canActivate: [requireSeatsChosen] },
              { path: 'boarding-pass', component: Page, canActivate: [requireCheckedIn] },
            ],
          },
        ]),
      ],
    });
    const store = TestBed.inject(CheckinStore);
    const booking = createBookings(new Date()).find((b) => b.reference === 'ORV9CF')!;
    store.startSession(booking);
    if (checkedIn) {
      store.completeCheckIn(booking, [
        {
          passengerId: 'p1',
          seatId: '20C',
          seatAssigned: false,
          sequence: 1,
          boardingGroup: 1,
          gate: 'B1',
          boardingUtc: booking.flight.departureUtc,
        },
      ]);
    }
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    return TestBed.inject(Router).url;
  }

  it('sends seats and review to the boarding pass once checked in', async () => {
    expect(await navigate('/orvenna/seats', true)).toBe('/orvenna/boarding-pass');
  });

  it('does not show boarding passes before check-in', async () => {
    expect(await navigate('/orvenna/boarding-pass', false)).toBe('/orvenna/seats');
  });
});
