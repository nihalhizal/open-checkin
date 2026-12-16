import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, Injector, afterNextRender, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { MessageKey } from '../../../core/i18n/messages/en';
import { Passenger, PassengerType } from '../../../domain/models';
import { CheckinStore } from '../checkin-store';
import { FlightSummary } from './flight-summary';
import { PassengerDetailsForm } from './passenger-details-form/passenger-details-form';

const TYPE_LABELS: Record<PassengerType, MessageKey> = {
  adult: 'passengers.type.adult',
  child: 'passengers.type.child',
  infant: 'passengers.type.infant',
};

type PassengerStatus = 'checkedIn' | 'complete' | 'missing';

const STATUS_LABELS: Record<PassengerStatus, MessageKey> = {
  checkedIn: 'passengers.status.checkedIn',
  complete: 'passengers.status.complete',
  missing: 'passengers.status.missing',
};

@Component({
  selector: 'app-passengers',
  imports: [RouterLink, FlightSummary, PassengerDetailsForm],
  templateUrl: './passengers.html',
  styleUrl: './passengers.scss',
})
export class Passengers {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(CheckinStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly injector = inject(Injector);

  protected readonly rows = computed(() => {
    const passengers = this.store.booking()?.passengers ?? [];
    const selection = this.store.selection();
    return passengers.map((passenger) => ({
      passenger,
      name: fullName(passenger),
      typeKey: TYPE_LABELS[passenger.type],
      status: statusOf(passenger),
      selected: selection.has(passenger.id),
      adultName: adultNameOf(passenger, passengers),
    }));
  });

  /** Why "continue" is unavailable, or null when the user can go on. */
  protected readonly blockedReason = computed(() => {
    const readiness = this.store.readiness();
    if (readiness.ready) {
      return null;
    }
    if (readiness.reason === 'none-selected') {
      return this.i18n.t('passengers.blocked.noneSelected');
    }
    const names = this.rows()
      .filter((row) => readiness.passengerIds.includes(row.passenger.id))
      .map((row) => row.name)
      .join(', ');
    return this.i18n.t('passengers.blocked.detailsMissing', { names });
  });

  protected statusLabel(status: PassengerStatus): string {
    return this.i18n.t(STATUS_LABELS[status]);
  }

  protected onSaved(passenger: Passenger): void {
    this.store.replacePassenger(passenger);
    void this.announcer.announce(this.i18n.t('details.saved', { name: fullName(passenger) }));
    // The form disappears after saving; keep keyboard focus on that passenger.
    afterNextRender(() => document.getElementById(`select-${passenger.id}`)?.focus(), {
      injector: this.injector,
    });
  }

  protected continue(): void {
    if (this.store.readiness().ready) {
      void this.router.navigate(['../seats'], { relativeTo: this.route });
    }
  }
}

function fullName(passenger: Passenger): string {
  return `${passenger.firstName} ${passenger.lastName}`;
}

function statusOf(passenger: Passenger): PassengerStatus {
  if (passenger.checkedIn) {
    return 'checkedIn';
  }
  return passenger.document ? 'complete' : 'missing';
}

function adultNameOf(passenger: Passenger, passengers: readonly Passenger[]): string | null {
  const adult = passengers.find((p) => p.id === passenger.accompanyingAdultId);
  return adult ? fullName(adult) : null;
}
