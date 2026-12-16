import { Injectable, computed, signal } from '@angular/core';
import { Booking } from '../../domain/models';

/**
 * State of one check-in session. Provided per brand route, so each airline
 * has its own instance and nothing leaks between brands.
 */
@Injectable()
export class CheckinStore {
  private readonly bookingState = signal<Booking | null>(null);

  readonly booking = this.bookingState.asReadonly();
  readonly hasBooking = computed(() => this.bookingState() !== null);
  readonly pendingPassengers = computed(
    () => this.bookingState()?.passengers.filter((p) => !p.checkedIn) ?? [],
  );

  startSession(booking: Booking): void {
    this.bookingState.set(booking);
  }
}
