import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { CheckinStore } from '../checkin-store';

/** Placeholder until confirmation and the boarding pass land in M4. */
@Component({
  selector: 'app-review',
  imports: [RouterLink],
  template: `
    <section class="stack" aria-labelledby="review-title">
      <h1 id="review-title">{{ i18n.t('review.title') }}</h1>
      <ul>
        @for (passenger of store.seatPassengers(); track passenger.id) {
          @let choice = store.seatChoices().get(passenger.id);
          <li>
            {{ passenger.firstName }} {{ passenger.lastName }}:
            @if (choice?.kind === 'seat') {
              <span class="mono">{{ choice.hold.seatId }}</span>
            } @else {
              {{ i18n.t('seats.passenger.random') }}
            }
          </li>
        }
      </ul>
      <p class="card">{{ i18n.t('review.comingSoon') }}</p>
      <a class="btn btn-secondary" routerLink="../seats">{{ i18n.t('review.back') }}</a>
    </section>
  `,
  styles: `
    .btn {
      align-self: flex-start;
    }
  `,
})
export class Review {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(CheckinStore);
}
