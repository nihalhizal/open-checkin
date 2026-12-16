import { Routes } from '@angular/router';
import { BrandConfig, provideBrand } from '../../core/brand/brand-config';
import {
  requireBooking,
  requireCheckedIn,
  requireReadyForSeats,
  requireSeatsChosen,
} from './checkin-guards';
import { CheckinStore } from './checkin-store';

/**
 * One route tree per brand. Each brand route gets its own environment injector,
 * so BRAND and CheckinStore are resolved per airline without any runtime checks.
 */
export function brandRoutes(brand: BrandConfig): Routes {
  return [
    {
      path: brand.id,
      providers: [provideBrand(brand), CheckinStore],
      loadComponent: () => import('./brand-shell/brand-shell').then((m) => m.BrandShell),
      children: [
        { path: '', pathMatch: 'full', redirectTo: 'find' },
        {
          path: 'find',
          title: 'steps.find',
          loadComponent: () => import('./find-booking/find-booking').then((m) => m.FindBooking),
        },
        {
          path: 'passengers',
          title: 'steps.passengers',
          canActivate: [requireBooking],
          loadComponent: () => import('./passengers/passengers').then((m) => m.Passengers),
        },
        {
          path: 'seats',
          title: 'steps.seats',
          canActivate: [requireReadyForSeats],
          loadComponent: () => import('./seats/seats').then((m) => m.Seats),
        },
        {
          path: 'review',
          title: 'steps.review',
          canActivate: [requireSeatsChosen],
          loadComponent: () => import('./review/review').then((m) => m.Review),
        },
        {
          path: 'boarding-pass',
          title: 'steps.boardingPass',
          canActivate: [requireCheckedIn],
          loadComponent: () =>
            import('./boarding-pass/boarding-passes').then((m) => m.BoardingPasses),
        },
      ],
    },
  ];
}
