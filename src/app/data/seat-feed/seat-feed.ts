import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

/** Something another passenger did to a seat on the same flight. */
export interface SeatEvent {
  readonly kind: 'taken' | 'released';
  readonly seatId: string;
}

/**
 * Raw frames from the transport. A WebSocket implementation would emit `open` from
 * `onopen`, map messages to `seat` frames and error the stream when the socket closes.
 */
export type SeatSocketFrame =
  { readonly kind: 'open' } | { readonly kind: 'seat'; readonly event: SeatEvent };

export interface SeatSocket {
  connect(flightNumber: string): Observable<SeatSocketFrame>;
}

export type SeatFeedStatus =
  | { readonly state: 'connecting' }
  | { readonly state: 'live' }
  | { readonly state: 'reconnecting'; readonly attempt: number; readonly delayMs: number }
  | { readonly state: 'offline' };

/** What the UI consumes: seat events plus the connection status, in one ordered stream. */
export type SeatFeedMessage =
  | { readonly type: 'status'; readonly status: SeatFeedStatus }
  | { readonly type: 'seat'; readonly event: SeatEvent };

export interface SeatFeed {
  watch(flightNumber: string): Observable<SeatFeedMessage>;
}

export const SEAT_SOCKET = new InjectionToken<SeatSocket>('SEAT_SOCKET');
export const SEAT_FEED = new InjectionToken<SeatFeed>('SEAT_FEED');
