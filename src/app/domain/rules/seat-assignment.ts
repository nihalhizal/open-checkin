import { Money, Passenger, SeatHold } from '../models';

/**
 * Simplified rules for who needs a seat and when seat selection is complete.
 * - Infants sit on an adult's lap and need no seat.
 * - Every other passenger needs either a held seat or, where the airline offers it,
 *   a free seat assigned at random at check-in.
 */

export type SeatChoice =
  | { readonly kind: 'seat'; readonly hold: SeatHold; readonly price: Money }
  | { readonly kind: 'random' };

export type SeatChoices = ReadonlyMap<string, SeatChoice>;

export function passengersNeedingSeats(selected: readonly Passenger[]): Passenger[] {
  return selected.filter((passenger) => passenger.type !== 'infant');
}

/** True when an infant among the selected passengers travels on this adult's lap. */
export function hasLapInfant(adultId: string, selected: readonly Passenger[]): boolean {
  return selected.some((passenger) => passenger.accompanyingAdultId === adultId);
}

export function passengersWithoutSeat(
  needingSeats: readonly Passenger[],
  choices: SeatChoices,
): Passenger[] {
  return needingSeats.filter((passenger) => !choices.has(passenger.id));
}

/** Prices of the chosen seats; a free random seat costs nothing. */
export function choicePrices(choices: SeatChoices): Money[] {
  return [...choices.values()].flatMap((choice) => (choice.kind === 'seat' ? [choice.price] : []));
}

/** Who to choose for next: the first passenger after `currentId` without a seat, wrapping around. */
export function nextPassengerWithoutSeat(
  needingSeats: readonly Passenger[],
  choices: SeatChoices,
  currentId: string | null,
): string | null {
  const start = needingSeats.findIndex((p) => p.id === currentId);
  const ordered = [...needingSeats.slice(start + 1), ...needingSeats.slice(0, start + 1)];
  return ordered.find((p) => !choices.has(p.id))?.id ?? null;
}
