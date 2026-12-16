import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { CheckinStore } from './checkin-store';

/** Builds a URL to another step of the same airline, e.g. /orvenna/find. */
function stepUrl(route: ActivatedRouteSnapshot, step: string) {
  const brandPath = route.parent?.routeConfig?.path ?? '';
  return inject(Router).createUrlTree(['/', brandPath, step]);
}

/** Steps after "find booking" need a booking; deep links without one go back to the start. */
export const requireBooking: CanActivateFn = (route) =>
  inject(CheckinStore).hasBooking() || stepUrl(route, 'find');

/** Seat selection needs selected passengers with complete details. */
export const requireReadyForSeats: CanActivateFn = (route) => {
  const store = inject(CheckinStore);
  if (!store.hasBooking()) {
    return stepUrl(route, 'find');
  }
  if (store.checkedIn()) {
    return stepUrl(route, 'boarding-pass');
  }
  return store.readiness().ready || stepUrl(route, 'passengers');
};

/** The review step needs a seat (or a free random seat) for everyone who needs one. */
export const requireSeatsChosen: CanActivateFn = (route) => {
  const store = inject(CheckinStore);
  if (!store.hasBooking()) {
    return stepUrl(route, 'find');
  }
  if (store.checkedIn()) {
    return stepUrl(route, 'boarding-pass');
  }
  if (!store.readiness().ready) {
    return stepUrl(route, 'passengers');
  }
  return store.seatsComplete() || stepUrl(route, 'seats');
};

/** Boarding passes exist only after check-in is confirmed. */
export const requireCheckedIn: CanActivateFn = (route) => {
  const store = inject(CheckinStore);
  return store.checkedIn() || stepUrl(route, store.hasBooking() ? 'review' : 'find');
};
