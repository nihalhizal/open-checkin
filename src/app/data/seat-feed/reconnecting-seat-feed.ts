import { Observable, concat, defer, map, of, switchMap, catchError, timer, tap } from 'rxjs';
import { BackoffPolicy, backoffDelay } from './backoff';
import { SeatFeed, SeatFeedMessage, SeatFeedStatus, SeatSocket } from './seat-feed';

const status = (value: SeatFeedStatus): SeatFeedMessage => ({ type: 'status', status: value });

/**
 * Wraps a socket with reconnect logic:
 * - emits `connecting`, then `live` once the socket opens;
 * - when the socket errors, emits `reconnecting` and retries after an exponential backoff;
 * - a connection that opened successfully resets the attempt counter;
 * - after `maxAttempts` failures in a row it emits `offline` and completes.
 * Unsubscribing closes the socket and cancels any pending retry timer.
 */
export function watchWithReconnect(
  socket: SeatSocket,
  flightNumber: string,
  policy: BackoffPolicy,
): Observable<SeatFeedMessage> {
  const connect = (failuresSoFar: number): Observable<SeatFeedMessage> =>
    defer(() => {
      let opened = false;
      return socket.connect(flightNumber).pipe(
        tap((frame) => {
          if (frame.kind === 'open') {
            opened = true;
          }
        }),
        map((frame): SeatFeedMessage =>
          frame.kind === 'open' ? status({ state: 'live' }) : { type: 'seat', event: frame.event },
        ),
        catchError(() => {
          const attempt = opened ? 1 : failuresSoFar + 1;
          if (attempt > policy.maxAttempts) {
            return of(status({ state: 'offline' }));
          }
          const delayMs = backoffDelay(attempt, policy);
          return concat(
            of(status({ state: 'reconnecting', attempt, delayMs })),
            timer(delayMs).pipe(switchMap(() => connect(attempt))),
          );
        }),
      );
    });

  return concat(of(status({ state: 'connecting' })), connect(0));
}

export class ReconnectingSeatFeed implements SeatFeed {
  constructor(
    private readonly socket: SeatSocket,
    private readonly policy: BackoffPolicy,
  ) {}

  watch(flightNumber: string): Observable<SeatFeedMessage> {
    return watchWithReconnect(this.socket, flightNumber, this.policy);
  }
}
