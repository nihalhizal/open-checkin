import { Routes } from '@angular/router';
import { BRANDS, DEFAULT_BRAND } from './core/brand/brands';
import { brandRoutes } from './features/checkin/checkin.routes';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: DEFAULT_BRAND.id },
  ...BRANDS.flatMap(brandRoutes),
  { path: '**', redirectTo: DEFAULT_BRAND.id },
];
