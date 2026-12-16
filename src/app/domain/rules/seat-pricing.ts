import { CurrencyCode, Money, Seat } from '../models';

/**
 * Seat pricing policies. Each airline picks one in its brand config; components only
 * call these functions and never ask which airline is active.
 * Amounts are in minor units of the brand currency. Simplified: no fare classes,
 * no dynamic pricing, no taxes.
 */
export type SeatPricingPolicy =
  | {
      /** Full-service: standard seats are included, better seats cost extra. */
      readonly kind: 'premium-seats-paid';
      readonly extraLegroom: number;
      readonly exitRow: number;
    }
  | {
      /** Low-cost: every chosen seat costs money, a random seat is free. */
      readonly kind: 'all-seats-paid';
      readonly standard: number;
      readonly extraLegroom: number;
      readonly exitRow: number;
    };

export type SeatCategory = 'standard' | 'extra-legroom' | 'exit-row';

export function seatCategory(seat: Seat): SeatCategory {
  if (seat.exitRow) {
    return 'exit-row';
  }
  return seat.extraLegroom ? 'extra-legroom' : 'standard';
}

export function seatPrice(seat: Seat, policy: SeatPricingPolicy, currency: CurrencyCode): Money {
  const category = seatCategory(seat);
  const amountMinor =
    category === 'exit-row'
      ? policy.exitRow
      : category === 'extra-legroom'
        ? policy.extraLegroom
        : policy.kind === 'all-seats-paid'
          ? policy.standard
          : 0;
  return { amountMinor, currency };
}

/** Airlines that charge for every seat let passengers skip choosing and get one for free. */
export function offersFreeRandomSeat(policy: SeatPricingPolicy): boolean {
  return policy.kind === 'all-seats-paid';
}

export function isFree(price: Money): boolean {
  return price.amountMinor === 0;
}

export function sumPrices(prices: readonly Money[], currency: CurrencyCode): Money {
  return {
    amountMinor: prices.reduce((total, price) => total + price.amountMinor, 0),
    currency,
  };
}
