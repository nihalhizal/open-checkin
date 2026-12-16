import { InjectionToken, Provider } from '@angular/core';
import { AirlineId, CurrencyCode } from '../../domain/models';
import { SeatPricingPolicy } from '../../domain/rules/seat-pricing';
import { Locale } from '../i18n/locale';
import { MessageKey } from '../i18n/messages/en';

/**
 * Everything that differs between airlines lives here. Components read the active
 * brand through the BRAND token and never branch on the airline id.
 */
export interface BrandConfig {
  readonly id: AirlineId;
  readonly name: string;
  /** Decorative logo mark; the brand name is always rendered as text next to it. */
  readonly logoSrc: string;
  readonly defaultLocale: Locale;
  readonly currency: CurrencyCode;
  readonly checkInWindow: { readonly opensHoursBefore: number; readonly closesHoursBefore: number };
  /** The business rule that differs most between the two demo airlines. */
  readonly seatPricing: SeatPricingPolicy;
  readonly demoBookings: readonly DemoBooking[];
  readonly theme: BrandTheme;
}

export interface DemoBooking {
  readonly reference: string;
  readonly lastName: string;
  readonly descriptionKey: MessageKey;
}

/** Design tokens applied as CSS custom properties (camelCase → --kebab-case). */
export interface BrandTheme {
  readonly colorSurface: string;
  readonly colorSurfaceRaised: string;
  readonly colorInk: string;
  readonly colorInkMuted: string;
  readonly colorBorder: string;
  readonly colorAccent: string;
  readonly colorOnAccent: string;
  readonly colorBand: string;
  readonly colorOnBand: string;
  readonly fontDisplay: string;
  readonly fontBody: string;
  readonly fontDisplayWeight: string;
  readonly radiusControl: string;
  readonly radiusCard: string;
}

export const BRAND = new InjectionToken<BrandConfig>('BRAND');

export function provideBrand(brand: BrandConfig): Provider {
  return { provide: BRAND, useValue: brand };
}
