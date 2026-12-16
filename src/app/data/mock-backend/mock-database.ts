import { Injectable } from '@angular/core';
import { Booking, Passenger } from '../../domain/models';
import { createBookings } from './fixtures';

/** In-memory data for the mock backend. Lives as long as the browser tab. */
@Injectable({ providedIn: 'root' })
export class MockDatabase {
  private bookingList: readonly Booking[] = createBookings(new Date());

  get bookings(): readonly Booking[] {
    return this.bookingList;
  }

  findBooking(reference: string): Booking | undefined {
    return this.bookingList.find((booking) => booking.reference === reference);
  }

  /** Replaces one passenger immutably, like a database row update. */
  updatePassenger(reference: string, passenger: Passenger): void {
    this.bookingList = this.bookingList.map((booking) =>
      booking.reference === reference
        ? {
            ...booking,
            passengers: booking.passengers.map((p) => (p.id === passenger.id ? passenger : p)),
          }
        : booking,
    );
  }
}
