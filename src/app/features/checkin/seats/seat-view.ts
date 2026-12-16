import { CabinLayout, Money, Passenger, Seat, SeatHold } from '../../../domain/models';
import { allSeats } from '../../../domain/rules/cabin';

/**
 * Same shape as the result of checkSeatEligibility (domain/rules/seat-eligibility.ts).
 * Declared here so the seat map only depends on the shape, not on the rule.
 */
export type RestrictionReason = 'infant-has-no-seat' | 'exit-row-age' | 'exit-row-with-infant';
export type EligibilityResult =
  { readonly eligible: true } | { readonly eligible: false; readonly reason: RestrictionReason };

/**
 * What one seat looks like for the passenger who is choosing right now.
 * Order of precedence: their own hold, a companion's hold, taken, restricted, available.
 */
export type SeatState =
  | { readonly kind: 'mine'; readonly passenger: Passenger }
  | { readonly kind: 'companion'; readonly passenger: Passenger }
  | { readonly kind: 'occupied' }
  | { readonly kind: 'restricted'; readonly reason: RestrictionReason }
  | { readonly kind: 'available' };

export interface SeatView {
  readonly seat: Seat;
  readonly state: SeatState;
  readonly price: Money;
}

export interface SeatViewInput {
  readonly cabin: CabinLayout;
  readonly occupiedSeatIds: ReadonlySet<string>;
  readonly holds: readonly SeatHold[];
  readonly passengers: readonly Passenger[];
  readonly activePassengerId: string | null;
  readonly eligibility: (seat: Seat) => EligibilityResult;
  readonly price: (seat: Seat) => Money;
}

export function buildSeatViews(input: SeatViewInput): ReadonlyMap<string, SeatView> {
  const passengersById = new Map(input.passengers.map((p) => [p.id, p]));
  const holdsBySeat = new Map(input.holds.map((hold) => [hold.seatId, hold]));

  const views = allSeats(input.cabin).map((seat): SeatView => {
    const hold = holdsBySeat.get(seat.id);
    const holder = hold ? passengersById.get(hold.passengerId) : undefined;
    return { seat, price: input.price(seat), state: stateOf(seat, holder) };
  });
  return new Map(views.map((view) => [view.seat.id, view]));

  function stateOf(seat: Seat, holder: Passenger | undefined): SeatState {
    if (holder) {
      return holder.id === input.activePassengerId
        ? { kind: 'mine', passenger: holder }
        : { kind: 'companion', passenger: holder };
    }
    if (input.occupiedSeatIds.has(seat.id)) {
      return { kind: 'occupied' };
    }
    const eligibility: EligibilityResult = input.activePassengerId
      ? input.eligibility(seat)
      : { eligible: true };
    return eligibility.eligible
      ? { kind: 'available' }
      : { kind: 'restricted', reason: eligibility.reason };
  }
}

/** Only free seats the active passenger may sit in can be chosen. */
export function isSelectable(view: SeatView): boolean {
  return view.state.kind === 'available';
}

export function initials(passenger: Passenger): string {
  return `${passenger.firstName.charAt(0)}${passenger.lastName.charAt(0)}`.toLocaleUpperCase();
}
