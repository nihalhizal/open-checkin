import { Seat } from '../models';
import {
  SeatPricingPolicy,
  isFree,
  offersFreeRandomSeat,
  seatCategory,
  seatPrice,
  sumPrices,
} from './seat-pricing';

function seat(overrides: Partial<Seat> = {}): Seat {
  return {
    id: '20C',
    row: 20,
    column: 'C',
    position: 'aisle',
    extraLegroom: false,
    exitRow: false,
    ...overrides,
  };
}

const STANDARD = seat();
const LEGROOM = seat({ id: '1C', row: 1, extraLegroom: true });
const EXIT = seat({ id: '12C', row: 12, extraLegroom: true, exitRow: true });

const PREMIUM_PAID: SeatPricingPolicy = {
  kind: 'premium-seats-paid',
  extraLegroom: 2500,
  exitRow: 1800,
};
const ALL_PAID: SeatPricingPolicy = {
  kind: 'all-seats-paid',
  standard: 24900,
  extraLegroom: 54900,
  exitRow: 44900,
};

describe('seatCategory', () => {
  it('treats exit rows as their own category even though they have extra legroom', () => {
    expect(seatCategory(STANDARD)).toBe('standard');
    expect(seatCategory(LEGROOM)).toBe('extra-legroom');
    expect(seatCategory(EXIT)).toBe('exit-row');
  });
});

describe('seatPrice with standard seats included', () => {
  it('charges only for extra legroom and exit rows', () => {
    expect(seatPrice(STANDARD, PREMIUM_PAID, 'EUR')).toEqual({ amountMinor: 0, currency: 'EUR' });
    expect(seatPrice(LEGROOM, PREMIUM_PAID, 'EUR').amountMinor).toBe(2500);
    expect(seatPrice(EXIT, PREMIUM_PAID, 'EUR').amountMinor).toBe(1800);
  });

  it('does not offer a free random seat, because standard seats are already free', () => {
    expect(offersFreeRandomSeat(PREMIUM_PAID)).toBe(false);
  });
});

describe('seatPrice when every seat is paid', () => {
  it('charges for every category', () => {
    expect(seatPrice(STANDARD, ALL_PAID, 'TRY')).toEqual({ amountMinor: 24900, currency: 'TRY' });
    expect(seatPrice(LEGROOM, ALL_PAID, 'TRY').amountMinor).toBe(54900);
    expect(seatPrice(EXIT, ALL_PAID, 'TRY').amountMinor).toBe(44900);
  });

  it('offers a free random seat instead', () => {
    expect(offersFreeRandomSeat(ALL_PAID)).toBe(true);
  });
});

describe('price helpers', () => {
  it('detects free prices', () => {
    expect(isFree({ amountMinor: 0, currency: 'EUR' })).toBe(true);
    expect(isFree({ amountMinor: 1, currency: 'EUR' })).toBe(false);
  });

  it('sums prices in minor units', () => {
    expect(
      sumPrices(
        [
          { amountMinor: 2500, currency: 'EUR' },
          { amountMinor: 1800, currency: 'EUR' },
        ],
        'EUR',
      ),
    ).toEqual({ amountMinor: 4300, currency: 'EUR' });
    expect(sumPrices([], 'TRY')).toEqual({ amountMinor: 0, currency: 'TRY' });
  });
});
