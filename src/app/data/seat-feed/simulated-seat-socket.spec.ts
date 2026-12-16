import { TestBed } from '@angular/core/testing';
import { Subscription } from 'rxjs';
import { MockDatabase } from '../mock-backend/mock-database';
import { seededRandom } from '../mock-backend/random';
import { SeatSocketFrame } from './seat-feed';
import {
  SEAT_SIMULATION,
  SeatSimulationConfig,
  SimulatedSeatSocket,
} from './simulated-seat-socket';

const NOW = Date.UTC(2026, 11, 16, 12, 0, 0);

function setup(overrides: Partial<SeatSimulationConfig> = {}) {
  const config: SeatSimulationConfig = {
    enabled: true,
    openDelayMs: 100,
    activityEveryMs: { minMs: 1000, maxMs: 1000 },
    releaseShare: 0,
    connectionLifetimeMs: { minMs: 60_000, maxMs: 60_000 },
    random: seededRandom(7),
    ...overrides,
  };
  TestBed.configureTestingModule({
    providers: [SimulatedSeatSocket, { provide: SEAT_SIMULATION, useValue: config }],
  });
  const db = TestBed.inject(MockDatabase);
  const socket = TestBed.inject(SimulatedSeatSocket);
  const frames: SeatSocketFrame[] = [];
  let failed: unknown = null;
  const watch = (flightNumber: string): Subscription =>
    socket.connect(flightNumber).subscribe({
      next: (frame) => frames.push(frame),
      error: (error: unknown) => (failed = error),
    });
  const booking = db.findBooking('ORV9CF')!;
  db.seatMapFor(booking, NOW);
  return { db, frames, watch, failed: () => failed, flight: booking.flight.number };
}

describe('SimulatedSeatSocket', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it('opens after a short delay and forwards seat changes of its flight only', () => {
    const { db, frames, watch, flight } = setup({ enabled: false });
    watch(flight);

    vi.advanceTimersByTime(99);
    expect(frames).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(frames).toEqual([{ kind: 'open' }]);

    db.occupySeat('OV 218', '20A', NOW);
    const free = db.freeSeatIds(flight, NOW)[0]!;
    db.occupySeat(flight, free, NOW);

    expect(frames).toEqual([
      { kind: 'open' },
      { kind: 'seat', event: { kind: 'taken', seatId: free } },
    ]);
  });

  it('lets other passengers take free seats, but never the contested demo seat', () => {
    const { frames, watch, flight } = setup();
    watch(flight);

    vi.advanceTimersByTime(100 + 30 * 1000);

    const taken = frames.filter((frame) => frame.kind === 'seat');
    expect(taken).toHaveLength(30);
    expect(taken.map((frame) => frame.event.seatId)).not.toContain('3C');
  });

  it('drops the connection after its lifetime so the feed has to reconnect', () => {
    const { watch, flight, failed } = setup();
    watch(flight);

    vi.advanceTimersByTime(100 + 59_999);
    expect(failed()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(failed()).toEqual(new Error('Simulated connection drop'));
  });

  it('stops all activity when unsubscribed', () => {
    const { db, watch, flight } = setup();
    const before = db.occupiedSeatIds(flight, NOW).length;

    watch(flight).unsubscribe();
    vi.advanceTimersByTime(10_000);

    expect(db.occupiedSeatIds(flight, NOW)).toHaveLength(before);
  });
});
