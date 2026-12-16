import { Passenger } from '../models';

/**
 * Simplified selection rules for who checks in together.
 * - Passengers who already checked in cannot be selected.
 * - An infant travels on an adult's lap, so they are always checked in together:
 *   selecting an infant selects their adult, deselecting the adult deselects the infant.
 */

export type Selection = ReadonlySet<string>;

export function initialSelection(passengers: readonly Passenger[]): Selection {
  return new Set(passengers.filter((p) => !p.checkedIn).map((p) => p.id));
}

export function toggleSelection(
  passengers: readonly Passenger[],
  selection: Selection,
  passengerId: string,
): Selection {
  const passenger = passengers.find((p) => p.id === passengerId);
  if (!passenger || passenger.checkedIn) {
    return selection;
  }

  const next = new Set(selection);
  if (next.has(passengerId)) {
    next.delete(passengerId);
    for (const infant of infantsOf(passengers, passengerId)) {
      next.delete(infant.id);
    }
  } else {
    next.add(passengerId);
    if (passenger.accompanyingAdultId) {
      next.add(passenger.accompanyingAdultId);
    }
  }
  return next;
}

export type CheckinReadiness =
  | { readonly ready: true }
  | { readonly ready: false; readonly reason: 'none-selected' }
  | { readonly ready: false; readonly reason: 'details-missing'; readonly passengerIds: string[] };

/** Everyone selected must have travel document details before seats can be chosen. */
export function checkinReadiness(
  passengers: readonly Passenger[],
  selection: Selection,
): CheckinReadiness {
  const selected = passengers.filter((p) => selection.has(p.id));
  if (selected.length === 0) {
    return { ready: false, reason: 'none-selected' };
  }
  const missing = selected.filter((p) => p.document === null).map((p) => p.id);
  return missing.length > 0
    ? { ready: false, reason: 'details-missing', passengerIds: missing }
    : { ready: true };
}

function infantsOf(passengers: readonly Passenger[], adultId: string): Passenger[] {
  return passengers.filter((p) => p.accompanyingAdultId === adultId);
}
