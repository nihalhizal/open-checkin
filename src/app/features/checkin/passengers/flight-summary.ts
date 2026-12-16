import { Component, inject, input } from '@angular/core';
import { I18n } from '../../../core/i18n/i18n';
import { Flight } from '../../../domain/models';

@Component({
  selector: 'app-flight-summary',
  template: `
    @let f = flight();
    <section
      class="card summary"
      [attr.aria-label]="
        i18n.t('flight.summary', {
          number: f.number,
          origin: f.origin.city,
          destination: f.destination.city,
        })
      "
    >
      <p class="route" aria-hidden="true">
        <span class="mono code">{{ f.origin.code }}</span>
        <span class="arrow">→</span>
        <span class="mono code">{{ f.destination.code }}</span>
        <span class="mono number">{{ f.number }}</span>
      </p>
      <dl>
        <div>
          <dt>{{ i18n.t('flight.departs') }}</dt>
          <dd>
            {{ i18n.formatDateTime(f.departureUtc, f.origin.timeZone) }}
            <span class="muted">({{ f.origin.city }}, {{ i18n.t('flight.localTime') }})</span>
          </dd>
        </div>
        <div>
          <dt>{{ i18n.t('flight.arrives') }}</dt>
          <dd>
            {{ i18n.formatDateTime(f.arrivalUtc, f.destination.timeZone) }}
            <span class="muted">({{ f.destination.city }}, {{ i18n.t('flight.localTime') }})</span>
          </dd>
        </div>
      </dl>
    </section>
  `,
  styles: `
    .summary {
      display: grid;
      gap: var(--space-3);
    }
    .route {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      align-items: baseline;
    }
    .code {
      font-size: var(--text-xl);
      font-weight: 700;
    }
    .number {
      margin-inline-start: auto;
      color: var(--color-ink-muted);
    }
    dl {
      display: grid;
      gap: var(--space-2);
      margin: 0;
    }
    dt {
      font-size: var(--text-sm);
      font-weight: 700;
    }
    dd {
      margin: 0;
    }
    .muted {
      color: var(--color-ink-muted);
      font-size: var(--text-sm);
    }
  `,
})
export class FlightSummary {
  protected readonly i18n = inject(I18n);
  readonly flight = input.required<Flight>();
}
