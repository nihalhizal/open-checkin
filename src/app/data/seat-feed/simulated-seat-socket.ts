import { Injectable, InjectionToken, inject } from '@angular/core';
import {
  EMPTY,
  Observable,
  defer,
  filter,
  ignoreElements,
  map,
  merge,
  mergeMap,
  of,
  repeat,
  switchMap,
  tap,
  throwError,
  timer,
} from 'rxjs';
import { CONTESTED_SEATS } from '../mock-backend/fixtures';
import { MockDatabase } from '../mock-backend/mock-database';
import { pickRandom } from '../mock-backend/random';
import { SeatSocket, SeatSocketFrame } from './seat-feed';

interface Range {
  readonly minMs: number;
  readonly maxMs: number;
}

export interface SeatSimulationConfig {
  /** Off: the socket still opens and forwards changes, but nobody else acts and it never drops. */
  readonly enabled: boolean;
  readonly openDelayMs: number;
  /** How often another (simulated) passenger takes or gives up a seat. */
  readonly activityEveryMs: Range;
  /** Share of activity that frees a seat instead of taking one. */
  readonly releaseShare: number;
  /** The connection drops after a random time in this range, to show reconnecting. */
  readonly connectionLifetimeMs: Range;
  readonly random: () => number;
}

/** Set this localStorage key to "off" to switch the simulation off (used by e2e tests). */
export const SIMULATION_STORAGE_KEY = 'open-checkin.simulation';

export const SEAT_SIMULATION = new InjectionToken<SeatSimulationConfig>('SEAT_SIMULATION', {
  factory: () => ({
    enabled: globalThis.localStorage?.getItem(SIMULATION_STORAGE_KEY) !== 'off',
    openDelayMs: 400,
    activityEveryMs: { minMs: 3000, maxMs: 8000 },
    releaseShare: 0.15,
    connectionLifetimeMs: { minMs: 40_000, maxMs: 80_000 },
    random: Math.random,
  }),
});

/**
 * Stands in for a WebSocket. It forwards every seat change of the mock database (including
 * the ones caused by our own hold requests) and, while connected, lets simulated passengers
 * take and free seats. The connection drops now and then so the reconnect logic is visible.
 */
@Injectable()
export class SimulatedSeatSocket implements SeatSocket {
  private readonly db = inject(MockDatabase);
  private readonly config = inject(SEAT_SIMULATION);

  connect(flightNumber: string): Observable<SeatSocketFrame> {
    return timer(this.config.openDelayMs).pipe(
      switchMap(() =>
        merge(
          of<SeatSocketFrame>({ kind: 'open' }),
          this.db.seatChanges.pipe(
            filter((change) => change.flightNumber === flightNumber),
            map((change): SeatSocketFrame => ({ kind: 'seat', event: change.event })),
          ),
          this.config.enabled ? this.otherPassengers(flightNumber) : EMPTY,
          this.config.enabled ? this.dropLater() : EMPTY,
        ),
      ),
    );
  }

  private otherPassengers(flightNumber: string): Observable<never> {
    return defer(() => timer(this.between(this.config.activityEveryMs))).pipe(
      tap(() => this.act(flightNumber)),
      repeat(),
      ignoreElements(),
    );
  }

  private act(flightNumber: string): void {
    const now = Date.now();
    if (this.config.random() < this.config.releaseShare) {
      const seatId = pickRandom(this.db.occupiedSeatIds(flightNumber, now), this.config.random);
      if (seatId) this.db.freeSeat(flightNumber, seatId, now);
      return;
    }
    // Leave the contested demo seat alone so the conflict stays reproducible.
    const free = this.db
      .freeSeatIds(flightNumber, now)
      .filter((id) => id !== CONTESTED_SEATS[flightNumber]);
    const seatId = pickRandom(free, this.config.random);
    if (seatId) this.db.occupySeat(flightNumber, seatId, now);
  }

  private dropLater(): Observable<never> {
    return timer(this.between(this.config.connectionLifetimeMs)).pipe(
      mergeMap(() => throwError(() => new Error('Simulated connection drop'))),
    );
  }

  private between(range: Range): number {
    return range.minMs + Math.round(this.config.random() * (range.maxMs - range.minMs));
  }
}
