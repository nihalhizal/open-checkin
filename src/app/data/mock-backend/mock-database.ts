import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { Booking, CabinLayout, Passenger, SeatHold, SeatMap } from '../../domain/models';
import { buildCabin } from '../../domain/rules/cabin';
import { HOLD_DURATION_MS } from '../../domain/rules/seat-hold';
import { SeatEvent } from '../seat-feed/seat-feed';
import { CABIN_BY_AIRLINE, createBookings, initialOccupiedSeats } from './fixtures';

export interface StoredHold extends SeatHold {
  readonly bookingReference: string;
  readonly expiresAtMs: number;
}

interface FlightSeats {
  readonly cabin: CabinLayout;
  readonly occupied: ReadonlySet<string>;
  readonly holds: readonly StoredHold[];
}

export interface SeatChange {
  readonly flightNumber: string;
  readonly event: SeatEvent;
}

/** In-memory data for the mock backend. Lives as long as the browser tab. */
@Injectable({ providedIn: 'root' })
export class MockDatabase {
  private bookingList: readonly Booking[] = createBookings(new Date());
  private readonly flights = new Map<string, FlightSeats>();
  private readonly changes = new Subject<SeatChange>();
  /** Check-in sequence numbers handed out per flight. */
  private readonly sequences = new Map<string, number>();

  /** Every seat that becomes taken or free, for the simulated real-time feed. */
  readonly seatChanges: Observable<SeatChange> = this.changes.asObservable();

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

  /**
   * The seat map as one booking sees it: seats held by other bookings count as occupied.
   * Expired holds are dropped first.
   */
  seatMapFor(booking: Booking, nowMs: number): { seatMap: SeatMap; holds: StoredHold[] } {
    const seats = this.flightSeats(booking, nowMs);
    const heldByOthers = seats.holds
      .filter((hold) => hold.bookingReference !== booking.reference)
      .map((hold) => hold.seatId);
    return {
      seatMap: {
        flightNumber: booking.flight.number,
        cabin: seats.cabin,
        occupiedSeatIds: [...seats.occupied, ...heldByOthers],
      },
      holds: seats.holds.filter((hold) => hold.bookingReference === booking.reference),
    };
  }

  /** True when nobody has the seat: not occupied and not held by another booking. */
  isSeatFree(booking: Booking, seatId: string, nowMs: number): boolean {
    const seats = this.flightSeats(booking, nowMs);
    return (
      !seats.occupied.has(seatId) &&
      !seats.holds.some(
        (hold) => hold.seatId === seatId && hold.bookingReference !== booking.reference,
      )
    );
  }

  /** Holds a seat for a passenger, replacing any earlier hold of that passenger. */
  holdSeat(booking: Booking, passengerId: string, seatId: string, nowMs: number): StoredHold {
    const seats = this.flightSeats(booking, nowMs);
    const expiresAtMs = nowMs + HOLD_DURATION_MS;
    const hold: StoredHold = {
      bookingReference: booking.reference,
      passengerId,
      seatId,
      expiresAtMs,
      expiresAtUtc: new Date(expiresAtMs).toISOString(),
    };
    const others = seats.holds.filter(
      (h) => !(h.bookingReference === booking.reference && h.passengerId === passengerId),
    );
    this.flights.set(booking.flight.number, { ...seats, holds: [...others, hold] });
    return hold;
  }

  releaseHold(booking: Booking, passengerId: string, nowMs: number): boolean {
    const seats = this.flightSeats(booking, nowMs);
    const remaining = seats.holds.filter(
      (h) => !(h.bookingReference === booking.reference && h.passengerId === passengerId),
    );
    this.flights.set(booking.flight.number, { ...seats, holds: remaining });
    return remaining.length !== seats.holds.length;
  }

  /**
   * Turns seats into occupied ones for check-in: drops the booking's holds on them,
   * tells every open feed and returns the next check-in sequence numbers, in order.
   */
  confirmSeats(booking: Booking, seatIds: readonly string[], nowMs: number): number[] {
    const flightNumber = booking.flight.number;
    const seats = this.flightSeats(booking, nowMs);
    const confirmed = new Set(seatIds);
    this.flights.set(flightNumber, {
      ...seats,
      occupied: new Set([...seats.occupied, ...seatIds]),
      holds: seats.holds.filter(
        (h) => !(h.bookingReference === booking.reference && confirmed.has(h.seatId)),
      ),
    });
    for (const seatId of seatIds) {
      this.changes.next({ flightNumber, event: { kind: 'taken', seatId } });
    }
    const start = this.sequences.get(flightNumber) ?? seats.occupied.size;
    this.sequences.set(flightNumber, start + seatIds.length);
    return seatIds.map((_, index) => start + index + 1);
  }

  /** Another passenger (simulated) takes a seat; every open feed hears about it. */
  occupySeat(flightNumber: string, seatId: string, nowMs: number): void {
    const seats = this.flightSeatsByNumber(flightNumber, nowMs);
    if (!seats || seats.occupied.has(seatId)) return;
    this.flights.set(flightNumber, { ...seats, occupied: new Set([...seats.occupied, seatId]) });
    this.changes.next({ flightNumber, event: { kind: 'taken', seatId } });
  }

  freeSeat(flightNumber: string, seatId: string, nowMs: number): void {
    const seats = this.flightSeatsByNumber(flightNumber, nowMs);
    if (!seats?.occupied.has(seatId)) return;
    const occupied = new Set(seats.occupied);
    occupied.delete(seatId);
    this.flights.set(flightNumber, { ...seats, occupied });
    this.changes.next({ flightNumber, event: { kind: 'released', seatId } });
  }

  /** Seats nobody has (not occupied, not held), for the simulation to pick from. */
  freeSeatIds(flightNumber: string, nowMs: number): string[] {
    const seats = this.flightSeatsByNumber(flightNumber, nowMs);
    if (!seats) return [];
    const taken = new Set([
      ...seats.occupied,
      ...seats.holds.filter((h) => h.expiresAtMs > nowMs).map((h) => h.seatId),
    ]);
    return seats.cabin.rows
      .flatMap((row) => row.seats)
      .map((seat) => seat.id)
      .filter((id) => !taken.has(id));
  }

  occupiedSeatIds(flightNumber: string, nowMs: number): string[] {
    return [...(this.flightSeatsByNumber(flightNumber, nowMs)?.occupied ?? [])];
  }

  private flightSeats(booking: Booking, nowMs: number): FlightSeats {
    return this.flightSeatsByNumber(booking.flight.number, nowMs) as FlightSeats;
  }

  /** Lazily creates the seat state of a flight and drops expired holds. */
  private flightSeatsByNumber(number: string, nowMs: number): FlightSeats | undefined {
    let seats = this.flights.get(number);
    if (!seats) {
      const airline = this.bookingList.find((b) => b.flight.number === number)?.airline;
      if (!airline) return undefined;
      const cabin = buildCabin(CABIN_BY_AIRLINE[airline]);
      seats = { cabin, occupied: new Set(initialOccupiedSeats(number, cabin)), holds: [] };
    }
    const active = seats.holds.filter((hold) => hold.expiresAtMs > nowMs);
    if (active.length !== seats.holds.length || !this.flights.has(number)) {
      seats = { ...seats, holds: active };
      this.flights.set(number, seats);
    }
    return seats;
  }
}
