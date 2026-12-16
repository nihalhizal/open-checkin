import {
  EnvironmentProviders,
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';
import { BackoffPolicy } from './backoff';
import { ReconnectingSeatFeed } from './reconnecting-seat-feed';
import { SEAT_FEED, SEAT_SOCKET } from './seat-feed';
import { SimulatedSeatSocket } from './simulated-seat-socket';

export const SEAT_FEED_BACKOFF = new InjectionToken<BackoffPolicy>('SEAT_FEED_BACKOFF', {
  factory: () => ({
    initialDelayMs: 1000,
    maxDelayMs: 15_000,
    maxAttempts: 5,
    random: Math.random,
  }),
});

/** The simulated socket today; a WebSocket implementation would replace only SEAT_SOCKET. */
export function provideSeatFeed(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: SEAT_SOCKET, useClass: SimulatedSeatSocket },
    {
      provide: SEAT_FEED,
      useFactory: () => new ReconnectingSeatFeed(inject(SEAT_SOCKET), inject(SEAT_FEED_BACKOFF)),
    },
  ]);
}
