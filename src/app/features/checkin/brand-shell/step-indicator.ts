import { Component, computed, inject, input } from '@angular/core';
import { I18n } from '../../../core/i18n/i18n';
import { MessageKey } from '../../../core/i18n/messages/en';

export const CHECKIN_STEPS = ['find', 'passengers', 'seats', 'review', 'boarding-pass'] as const;
export type CheckinStep = (typeof CHECKIN_STEPS)[number];

const STEP_LABELS: Record<CheckinStep, MessageKey> = {
  find: 'steps.find',
  passengers: 'steps.passengers',
  seats: 'steps.seats',
  review: 'steps.review',
  'boarding-pass': 'steps.boardingPass',
};

@Component({
  selector: 'app-step-indicator',
  template: `
    <nav [attr.aria-label]="i18n.t('steps.label')">
      <ol>
        @for (step of steps(); track step.id) {
          <li [class]="step.state" [attr.aria-current]="step.state === 'current' ? 'step' : null">
            <span class="marker" aria-hidden="true">{{
              step.state === 'done' ? '✓' : step.index
            }}</span>
            <span class="label">{{ i18n.t(step.labelKey) }}</span>
          </li>
        }
      </ol>
    </nav>
  `,
  styleUrl: './step-indicator.scss',
})
export class StepIndicator {
  protected readonly i18n = inject(I18n);
  readonly current = input.required<CheckinStep>();

  protected readonly steps = computed(() => {
    const currentIndex = CHECKIN_STEPS.indexOf(this.current());
    return CHECKIN_STEPS.map((id, index) => ({
      id,
      index: index + 1,
      labelKey: STEP_LABELS[id],
      state: index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'todo',
    }));
  });
}
