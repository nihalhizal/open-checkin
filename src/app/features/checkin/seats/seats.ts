import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { Passenger } from '../../../domain/models';
import { CheckinStore } from '../checkin-store';
import { HoldCountdown } from './hold-countdown/hold-countdown';
import { SeatMap, describeSeat } from './seat-map/seat-map';
import { SeatSelection } from './seat-selection';

@Component({
  selector: 'app-seats',
  imports: [RouterLink, SeatMap, HoldCountdown],
  providers: [SeatSelection],
  templateUrl: './seats.html',
  styleUrl: './seats.scss',
})
export class Seats {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(CheckinStore);
  protected readonly selection = inject(SeatSelection);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly rail = computed(() => {
    const choices = this.store.seatChoices();
    const selected = this.store.selectedPassengers();
    return this.store.seatPassengers().map((passenger) => {
      const choice = choices.get(passenger.id);
      const infant = selected.find((p) => p.accompanyingAdultId === passenger.id);
      return {
        passenger,
        name: fullName(passenger),
        hold: choice?.kind === 'seat' ? choice.hold : null,
        random: choice?.kind === 'random',
        expiresAt: choice?.kind === 'seat' ? Date.parse(choice.hold.expiresAtUtc) : 0,
        infantName: infant ? fullName(infant) : null,
        active: passenger.id === this.selection.activePassengerId(),
      };
    });
  });

  protected readonly activeName = computed(() => {
    const active = this.selection.activePassenger();
    return active ? fullName(active) : null;
  });

  protected readonly activeChoice = computed(() => {
    const active = this.selection.activePassenger();
    return active ? (this.store.seatChoices().get(active.id) ?? null) : null;
  });

  protected readonly focusedDescription = computed(() => {
    const id = this.selection.focusedSeatId();
    const view = id ? this.selection.views().get(id) : undefined;
    return view ? describeSeat(view, this.i18n) : null;
  });

  protected readonly problemText = computed(() => {
    const problem = this.selection.problem();
    if (!problem) return null;
    const key = problem.kind === 'conflict' ? 'seats.conflict' : 'seats.holdFailed';
    return this.i18n.t(key, { seat: problem.seatId });
  });

  protected readonly feedText = computed(() => {
    const status = this.selection.feedStatus();
    switch (status.state) {
      case 'connecting':
        return this.i18n.t('seats.feed.connecting');
      case 'live':
        return this.i18n.t('seats.feed.live');
      case 'reconnecting':
        return this.i18n.t('seats.feed.reconnecting', {
          seconds: Math.ceil(status.delayMs / 1000),
          attempt: status.attempt,
        });
      case 'offline':
        return this.i18n.t('seats.feed.offline');
    }
  });

  protected readonly blockedReason = computed(() => {
    const missing = this.store.passengersWithoutSeat();
    return missing.length > 0
      ? this.i18n.t('seats.blocked', { names: missing.map(fullName).join(', ') })
      : null;
  });

  protected continue(): void {
    if (this.store.seatsComplete()) {
      void this.router.navigate(['../review'], { relativeTo: this.route });
    }
  }
}

function fullName(passenger: Passenger): string {
  return `${passenger.firstName} ${passenger.lastName}`;
}
