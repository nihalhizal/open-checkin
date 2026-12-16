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
  return store.readiness().ready || stepUrl(route, 'passengers');
};
