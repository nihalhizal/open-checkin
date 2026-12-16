import { Injectable } from '@angular/core';
import { Booking } from '../../domain/models';
import { createBookings } from './fixtures';

/** In-memory data for the mock backend. Lives as long as the browser tab. */
@Injectable({ providedIn: 'root' })
export class MockDatabase {
  readonly bookings: readonly Booking[] = createBookings(new Date());
}
