import { Observable } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { BackoffPolicy } from './backoff';
import { watchWithReconnect } from './reconnecting-seat-feed';
import { SeatFeedMessage, SeatSocket, SeatSocketFrame } from './seat-feed';

const POLICY: BackoffPolicy = {
  initialDelayMs: 10,
  maxDelayMs: 40,
  maxAttempts: 3,
  random: () => 1,
};

const FRAMES: Record<string, SeatSocketFrame> = {
  o: { kind: 'open' },
  a: { kind: 'seat', event: { kind: 'taken', seatId: '12A' } },
  b: { kind: 'seat', event: { kind: 'released', seatId: '3F' } },
};

const MESSAGES: Record<string, SeatFeedMessage> = {
  c: { type: 'status', status: { state: 'connecting' } },
  l: { type: 'status', status: { state: 'live' } },
  a: { type: 'seat', event: { kind: 'taken', seatId: '12A' } },
  b: { type: 'seat', event: { kind: 'released', seatId: '3F' } },
  x: { type: 'status', status: { state: 'offline' } },
  1: { type: 'status', status: { state: 'reconnecting', attempt: 1, delayMs: 10 } },
  2: { type: 'status', status: { state: 'reconnecting', attempt: 2, delayMs: 20 } },
  3: { type: 'status', status: { state: 'reconnecting', attempt: 3, delayMs: 40 } },
};

/** A socket that returns the next prepared connection on every connect() call. */
function scriptedSocket(connections: Observable<SeatSocketFrame>[]): SeatSocket & {
  readonly calls: number;
} {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    connect: () => {
      const next = connections[calls++];
      if (!next) throw new Error('Unexpected connect()');
      return next;
    },
  };
}

describe('watchWithReconnect', () => {
  let scheduler: TestScheduler;

  beforeEach(() => {
    scheduler = new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
  });

  it('reports connecting, then live, then forwards seat events', () => {
    scheduler.run(({ cold, expectObservable }) => {
      const socket = scriptedSocket([cold('-o-a-b', FRAMES)]);

      expectObservable(watchWithReconnect(socket, 'OV 218', POLICY)).toBe('cl-a-b', MESSAGES);
    });
  });

  it('reconnects after a dropped connection and resets the attempt counter', () => {
    scheduler.run(({ cold, expectObservable }) => {
      const socket = scriptedSocket([
        cold('-o-a-#', FRAMES),
        // Retried after 10 ms: it opens and drops again, so this is attempt 1 again, not 2.
        cold('-o#', FRAMES),
        cold('-o-b', FRAMES),
      ]);

      expectObservable(watchWithReconnect(socket, 'OV 218', POLICY)).toBe(
        'cl-a-1 10ms l1 10ms l-b',
        MESSAGES,
      );
    });
  });

  it('backs off exponentially and gives up after the maximum attempts', () => {
    scheduler.run(({ cold, expectObservable }) => {
      const socket = scriptedSocket([cold('#'), cold('#'), cold('#'), cold('#')]);

      // Retries wait 10, 20 and 40 ms, then the feed reports offline and completes.
      expectObservable(watchWithReconnect(socket, 'OV 218', POLICY)).toBe(
        '(c1) 6ms 2 19ms 3 39ms (x|)',
        MESSAGES,
      );
    });
  });

  it('cancels the pending retry when the subscriber leaves', () => {
    scheduler.run(({ cold, expectObservable, flush }) => {
      const socket = scriptedSocket([cold('#'), cold('o')]);

      expectObservable(watchWithReconnect(socket, 'OV 218', POLICY), '^ 5ms !').toBe(
        '(c1)',
        MESSAGES,
      );
      flush();
      expect(socket.calls).toBe(1);
    });
  });
});
