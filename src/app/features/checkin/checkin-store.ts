import { Injectable, computed, signal } from '@angular/core';
import { BoardingPass, Booking, Money, Passenger, SeatHold } from '../../domain/models';
import {
  Selection,
  checkinReadiness,
  initialSelection,
  toggleSelection,
} from '../../domain/rules/passenger-selection';
import {
  SeatChoice,
  SeatChoices,
  passengersNeedingSeats,
  passengersWithoutSeat,
} from '../../domain/rules/seat-assignment';

/**
 * State of one check-in session. Provided per brand route, so each airline
 * has its own instance and nothing leaks between brands.
 * Business decisions are delegated to pure functions in domain/rules.
 */
@Injectable()
export class CheckinStore {
  private readonly bookingState = signal<Booking | null>(null);
  private readonly selectionState = signal<Selection>(new Set());
  private readonly choicesState = signal<SeatChoices>(new Map());
  private readonly passesState = signal<readonly BoardingPass[]>([]);

  readonly booking = this.bookingState.asReadonly();
  readonly selection = this.selectionState.asReadonly();
  readonly boardingPasses = this.passesState.asReadonly();
  /** True once check-in is confirmed; the earlier steps are closed from then on. */
  readonly checkedIn = computed(() => this.passesState().length > 0);

  readonly hasBooking = computed(() => this.bookingState() !== null);
  private readonly passengers = computed(() => this.bookingState()?.passengers ?? []);

  readonly pendingPassengers = computed(() => this.passengers().filter((p) => !p.checkedIn));
  readonly selectedPassengers = computed(() =>
    this.passengers().filter((p) => this.selectionState().has(p.id)),
  );
  readonly readiness = computed(() => checkinReadiness(this.passengers(), this.selectionState()));

  readonly seatPassengers = computed(() => passengersNeedingSeats(this.selectedPassengers()));
  /** Seat choices of the passengers who are checking in now. */
  readonly seatChoices = computed<SeatChoices>(() => {
    const ids = new Set(this.seatPassengers().map((p) => p.id));
    return new Map([...this.choicesState()].filter(([id]) => ids.has(id)));
  });
  readonly passengersWithoutSeat = computed(() =>
    passengersWithoutSeat(this.seatPassengers(), this.seatChoices()),
  );
  readonly seatsComplete = computed(
    () => this.readiness().ready && this.passengersWithoutSeat().length === 0,
  );

  startSession(booking: Booking): void {
    this.bookingState.set(booking);
    this.selectionState.set(initialSelection(booking.passengers));
    this.choicesState.set(new Map());
    this.passesState.set([]);
  }

  /** Applies a confirmed check-in: the updated booking and its boarding passes. */
  completeCheckIn(booking: Booking, passes: readonly BoardingPass[]): void {
    this.bookingState.set(booking);
    this.passesState.set(passes);
  }

  setHold(hold: SeatHold, price: Money): void {
    this.setChoice(hold.passengerId, { kind: 'seat', hold, price });
  }

  chooseRandomSeat(passengerId: string): void {
    this.setChoice(passengerId, { kind: 'random' });
  }

  clearSeatChoice(passengerId: string): void {
    this.choicesState.update((choices) => {
      const next = new Map(choices);
      next.delete(passengerId);
      return next;
    });
  }

  private setChoice(passengerId: string, choice: SeatChoice): void {
    this.choicesState.update((choices) => new Map(choices).set(passengerId, choice));
  }

  toggle(passengerId: string): void {
    this.selectionState.update((selection) =>
      toggleSelection(this.passengers(), selection, passengerId),
    );
  }

  /** Applies a passenger returned by the API after a successful save. */
  replacePassenger(updated: Passenger): void {
    this.bookingState.update((booking) =>
      booking
        ? {
            ...booking,
            passengers: booking.passengers.map((p) => (p.id === updated.id ? updated : p)),
          }
        : booking,
    );
  }
}
