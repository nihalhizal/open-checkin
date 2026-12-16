import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { createBookings } from '../../data/mock-backend/fixtures';
import { requireBooking } from './checkin-guards';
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
