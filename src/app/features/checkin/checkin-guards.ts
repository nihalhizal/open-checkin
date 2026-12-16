import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { CheckinStore } from './checkin-store';

/** Steps after "find booking" need a booking; deep links without one go back to the start. */
export const requireBooking: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  if (inject(CheckinStore).hasBooking()) {
    return true;
  }
  const brandPath = route.parent?.routeConfig?.path ?? '';
  return inject(Router).createUrlTree(['/', brandPath, 'find']);
};
