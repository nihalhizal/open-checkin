import { LiveAnnouncer } from '@angular/cdk/a11y';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, map, of, switchMap } from 'rxjs';
import { BRAND } from '../../../core/brand/brand-config';
import { I18n } from '../../../core/i18n/i18n';
import { ApiFailure, BookingApi, toApiFailure } from '../../../data/booking-api';
import { SEAT_FEED, SeatFeedMessage, SeatFeedStatus } from '../../../data/seat-feed/seat-feed';
import { Money, SeatHold, SeatMap } from '../../../domain/models';
import { findSeat } from '../../../domain/rules/cabin';
import {
  choicePrices,
  hasLapInfant,
  nextPassengerWithoutSeat,
} from '../../../domain/rules/seat-assignment';
import { checkSeatEligibility } from '../../../domain/rules/seat-eligibility';
import { offersFreeRandomSeat, seatPrice, sumPrices } from '../../../domain/rules/seat-pricing';
import { CheckinStore } from '../checkin-store';
import { SeatView, buildSeatViews } from './seat-view';

export type SeatMapLoad = 'loading' | 'error' | 'ready';

/** Something went wrong with the last seat the user tried to hold. */
export type HoldProblem =
  | { readonly kind: 'conflict'; readonly seatId: string }
  | { readonly kind: 'failed'; readonly seatId: string };

type HoldResult =
  | { readonly ok: true; readonly hold: SeatHold }
  | { readonly ok: false; readonly seatId: string; readonly failure: ApiFailure };

/**
 * Orchestrates the seat step for one visit of the page: loads the map, keeps it live
 * through the seat feed, and turns seat choices into holds on the server.
 * Provided by the Seats component, so everything stops when the page is left.
 * The decisions themselves (prices, eligibility, who is next) are pure functions.
 */
@Injectable()
export class SeatSelection {
  private readonly api = inject(BookingApi);
  private readonly feed = inject(SEAT_FEED);
  private readonly store = inject(CheckinStore);
  private readonly brand = inject(BRAND);
  private readonly i18n = inject(I18n);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly destroyRef = inject(DestroyRef);

  readonly load = signal<SeatMapLoad>('loading');
  readonly seatMap = signal<SeatMap | null>(null);
  private readonly occupied = signal<ReadonlySet<string>>(new Set());
  readonly feedStatus = signal<SeatFeedStatus>({ state: 'connecting' });
  readonly activePassengerId = signal<string | null>(null);
  readonly pendingSeatId = signal<string | null>(null);
  readonly problem = signal<HoldProblem | null>(null);
  readonly focusedSeatId = signal<string | null>(null);

  readonly offersRandomSeat = offersFreeRandomSeat(this.brand.seatPricing);

  readonly activePassenger = computed(
    () => this.store.seatPassengers().find((p) => p.id === this.activePassengerId()) ?? null,
  );

  readonly views = computed(() => {
    const seatMap = this.seatMap();
    if (!seatMap) return new Map<string, SeatView>();
    const active = this.activePassenger();
    const selected = this.store.selectedPassengers();
    const departureUtc = this.store.booking()?.flight.departureUtc ?? '';
    const holds = [...this.store.seatChoices().values()].flatMap((choice) =>
      choice.kind === 'seat' ? [choice.hold] : [],
    );
    return buildSeatViews({
      cabin: seatMap.cabin,
      occupiedSeatIds: this.occupied(),
      holds,
      passengers: this.store.seatPassengers(),
      activePassengerId: active?.id ?? null,
      eligibility: (seat) =>
        active
          ? checkSeatEligibility({
              passenger: active,
              seat,
              departureUtc,
              travelsWithInfant: hasLapInfant(active.id, selected),
            })
          : { eligible: true },
      price: (seat) => seatPrice(seat, this.brand.seatPricing, this.brand.currency),
    });
  });

  readonly total = computed(() =>
    sumPrices(choicePrices(this.store.seatChoices()), this.brand.currency),
  );

  private readonly loads = new Subject<{ readonly silent: boolean }>();
  private readonly connections = new Subject<string>();
  private readonly holdRequests = new Subject<{ passengerId: string; seatId: string }>();

  constructor() {
    this.loads
      .pipe(
        switchMap(({ silent }) => {
          if (!silent) this.load.set('loading');
          return this.api.seatMap(this.reference()).pipe(
            map((response) => ({ ok: true as const, response })),
            catchError(() => of({ ok: false as const })),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (!result.ok) {
          this.load.set('error');
          return;
        }
        const { seatMap, holds } = result.response;
        this.seatMap.set(seatMap);
        this.occupied.set(new Set(seatMap.occupiedSeatIds));
        // The server is the source of truth for holds: drop local ones it no longer has.
        for (const [passengerId, choice] of this.store.seatChoices()) {
          if (choice.kind === 'seat' && !holds.some((h) => h.passengerId === passengerId)) {
            this.store.clearSeatChoice(passengerId);
          }
        }
        for (const hold of holds) this.store.setHold(hold, this.priceOf(seatMap, hold.seatId));
        if (this.load() !== 'ready') {
          this.load.set('ready');
          this.activePassengerId.set(
            this.nextPassenger(null) ?? this.store.seatPassengers()[0]?.id ?? null,
          );
          this.connections.next(seatMap.flightNumber);
        }
      });

    // switchMap: reconnecting by hand replaces the old feed subscription.
    this.connections
      .pipe(
        switchMap((flightNumber) => this.feed.watch(flightNumber)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((message) => this.onFeedMessage(message));

    // switchMap: choosing another seat while a hold is pending cancels that request.
    this.holdRequests
      .pipe(
        switchMap(({ passengerId, seatId }) =>
          this.api.holdSeat(this.reference(), passengerId, seatId).pipe(
            map((hold): HoldResult => ({ ok: true, hold })),
            catchError((error: unknown) =>
              of<HoldResult>({ ok: false, seatId, failure: toApiFailure(error) }),
            ),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => this.onHoldResult(result));

    this.loads.next({ silent: false });
  }

  retryLoad(): void {
    this.loads.next({ silent: false });
  }

  reconnect(): void {
    const seatMap = this.seatMap();
    if (seatMap) this.connections.next(seatMap.flightNumber);
  }

  choosePassenger(passengerId: string): void {
    this.activePassengerId.set(passengerId);
    this.problem.set(null);
  }

  chooseSeat(seatId: string): void {
    const passenger = this.activePassenger();
    if (!passenger) return;
    this.problem.set(null);
    this.pendingSeatId.set(seatId);
    this.holdRequests.next({ passengerId: passenger.id, seatId });
  }

  /** Low-cost airlines: skip choosing and get a free seat assigned at check-in. */
  chooseRandomSeat(): void {
    const passenger = this.activePassenger();
    if (!passenger) return;
    this.releaseHoldOf(passenger.id);
    this.store.chooseRandomSeat(passenger.id);
    void this.announcer.announce(
      this.i18n.t('seats.random.chosen', { name: `${passenger.firstName} ${passenger.lastName}` }),
    );
    this.activePassengerId.set(this.nextPassenger(passenger.id) ?? passenger.id);
  }

  chooseSeatInstead(passengerId: string): void {
    this.store.clearSeatChoice(passengerId);
    this.activePassengerId.set(passengerId);
  }

  /** Called by the countdown: the server has released the seat by now. */
  holdExpired(passengerId: string): void {
    this.store.clearSeatChoice(passengerId);
    if (!this.activePassengerId()) this.activePassengerId.set(passengerId);
  }

  private onFeedMessage(message: SeatFeedMessage): void {
    if (message.type === 'status') {
      const wasReconnecting = this.feedStatus().state === 'reconnecting';
      this.feedStatus.set(message.status);
      if (message.status.state === 'live' && wasReconnecting) {
        // Events may have been missed while disconnected: fetch the map again.
        this.loads.next({ silent: true });
      }
      if (message.status.state === 'offline') {
        void this.announcer.announce(this.i18n.t('seats.feed.offline'));
      }
      return;
    }
    const { kind, seatId } = message.event;
    this.occupied.update((seats) => {
      const next = new Set(seats);
      if (kind === 'taken') next.add(seatId);
      else next.delete(seatId);
      return next;
    });
    // Only interrupt screen reader users when it concerns the seat they are on, and not
    // for the seat they just tried to hold: the conflict alert already says it.
    const ownAttempt = seatId === this.pendingSeatId() || seatId === this.problem()?.seatId;
    if (kind === 'taken' && seatId === this.focusedSeatId() && !ownAttempt) {
      void this.announcer.announce(this.i18n.t('seats.takenLive', { seat: seatId }));
    }
  }

  private onHoldResult(result: HoldResult): void {
    this.pendingSeatId.set(null);
    if (result.ok) {
      const { hold } = result;
      const seatMap = this.seatMap();
      if (seatMap) this.store.setHold(hold, this.priceOf(seatMap, hold.seatId));
      const passenger = this.store.seatPassengers().find((p) => p.id === hold.passengerId);
      if (passenger) {
        void this.announcer.announce(
          this.i18n.t('seats.held', {
            seat: hold.seatId,
            name: `${passenger.firstName} ${passenger.lastName}`,
          }),
        );
      }
      this.activePassengerId.set(this.nextPassenger(hold.passengerId) ?? hold.passengerId);
      return;
    }
    if (result.failure === 'conflict') {
      this.occupied.update((seats) => new Set(seats).add(result.seatId));
      this.problem.set({ kind: 'conflict', seatId: result.seatId });
    } else {
      this.problem.set({ kind: 'failed', seatId: result.seatId });
    }
  }

  private releaseHoldOf(passengerId: string): void {
    if (this.store.seatChoices().get(passengerId)?.kind !== 'seat') return;
    this.api
      .releaseHold(this.reference(), passengerId)
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  private priceOf(seatMap: SeatMap, seatId: string): Money {
    const seat = findSeat(seatMap.cabin, seatId);
    return seat
      ? seatPrice(seat, this.brand.seatPricing, this.brand.currency)
      : { amountMinor: 0, currency: this.brand.currency };
  }

  private nextPassenger(currentId: string | null): string | null {
    return nextPassengerWithoutSeat(
      this.store.seatPassengers(),
      this.store.seatChoices(),
      currentId,
    );
  }

  private reference(): string {
    return this.store.booking()?.reference ?? '';
  }
}
