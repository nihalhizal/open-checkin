import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { CheckinStore } from '../checkin-store';

/** Placeholder until the seat map lands in M3. */
@Component({
  selector: 'app-seats',
  imports: [RouterLink],
  template: `
    <section class="stack" aria-labelledby="seats-title">
      <h1 id="seats-title">{{ i18n.t('seats.title') }}</h1>
      <ul>
        @for (passenger of store.selectedPassengers(); track passenger.id) {
          <li>{{ passenger.firstName }} {{ passenger.lastName }}</li>
        }
      </ul>
      <p class="card">{{ i18n.t('seats.comingSoon') }}</p>
      <a class="btn btn-secondary" routerLink="../passengers">{{ i18n.t('seats.back') }}</a>
    </section>
  `,
  styles: `
    .btn {
      align-self: flex-start;
    }
  `,
})
export class Seats {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(CheckinStore);
}
