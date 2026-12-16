import { BrandConfig } from './brand-config';

/** Fictional full-service airline. */
export const ORVENNA: BrandConfig = {
  id: 'orvenna',
  name: 'Orvenna Airways',
  logoSrc: 'brands/orvenna.svg',
  defaultLocale: 'en',
  currency: 'EUR',
  checkInWindow: { opensHoursBefore: 48, closesHoursBefore: 1 },
  seatPricing: { kind: 'premium-seats-paid', extraLegroom: 2500, exitRow: 1800 },
  demoBookings: [
    { reference: 'ORV7K2', lastName: 'Yılmaz', descriptionKey: 'demo.twoAdults' },
    { reference: 'ORV3IN', lastName: 'Demir', descriptionKey: 'demo.adultWithInfant' },
    { reference: 'ORV9CF', lastName: 'Kaya', descriptionKey: 'demo.seatConflict' },
    { reference: 'ERR500', lastName: 'Test', descriptionKey: 'demo.serverError' },
  ],
  theme: {
    colorSurface: '#fbf7f0',
    colorSurfaceRaised: '#ffffff',
    colorInk: '#14213d',
    colorInkMuted: '#4a5163',
    colorBorder: '#767c86',
    colorAccent: '#b4472a',
    colorOnAccent: '#ffffff',
    colorBand: '#14213d',
    colorOnBand: '#fbf7f0',
    fontDisplay: "'Source Serif 4 Variable', Georgia, serif",
    fontBody: "'Public Sans Variable', system-ui, sans-serif",
    fontDisplayWeight: '600',
    radiusControl: '6px',
    radiusCard: '12px',
  },
};

/** Fictional low-cost airline. */
export const PIKKO: BrandConfig = {
  id: 'pikko',
  name: 'Pikko',
  logoSrc: 'brands/pikko.svg',
  defaultLocale: 'tr',
  currency: 'TRY',
  checkInWindow: { opensHoursBefore: 24, closesHoursBefore: 2 },
  seatPricing: { kind: 'all-seats-paid', standard: 24900, extraLegroom: 54900, exitRow: 44900 },
  demoBookings: [
    { reference: 'PKK4LW', lastName: 'Aydın', descriptionKey: 'demo.family' },
    { reference: 'PKK0DN', lastName: 'Arslan', descriptionKey: 'demo.alreadyCheckedIn' },
    { reference: 'ERR500', lastName: 'Test', descriptionKey: 'demo.serverError' },
  ],
  theme: {
    colorSurface: '#ffffff',
    colorSurfaceRaised: '#fff9e0',
    colorInk: '#111111',
    colorInkMuted: '#4b4b4b',
    colorBorder: '#6b6b6b',
    colorAccent: '#111111',
    colorOnAccent: '#ffd23f',
    colorBand: '#ffd23f',
    colorOnBand: '#111111',
    fontDisplay: "'Barlow Condensed', 'Arial Narrow', sans-serif",
    fontBody: "'Barlow', system-ui, sans-serif",
    fontDisplayWeight: '700',
    radiusControl: '999px',
    radiusCard: '4px',
  },
};

export const BRANDS: readonly BrandConfig[] = [ORVENNA, PIKKO];
export const DEFAULT_BRAND = ORVENNA;
