import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { MessageKey } from '../../../core/i18n/messages/en';
import { Passenger, PassengerType } from '../../../domain/models';
import { CheckinStore } from '../checkin-store';
import { FlightSummary } from './flight-summary';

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

/** Read-only in M1; selection and the details form arrive in M2. */
@Component({
  selector: 'app-passengers',
  imports: [RouterLink, FlightSummary],
  templateUrl: './passengers.html',
  styleUrl: './passengers.scss',
})
export class Passengers {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(CheckinStore);

  protected readonly rows = computed(() =>
    (this.store.booking()?.passengers ?? []).map((passenger) => ({
      passenger,
      typeKey: TYPE_LABELS[passenger.type],
      status: statusOf(passenger),
    })),
  );

  protected statusLabel(status: PassengerStatus): string {
    return this.i18n.t(STATUS_LABELS[status]);
  }
}

function statusOf(passenger: Passenger): PassengerStatus {
  if (passenger.checkedIn) {
    return 'checkedIn';
  }
  return passenger.document ? 'complete' : 'missing';
}
