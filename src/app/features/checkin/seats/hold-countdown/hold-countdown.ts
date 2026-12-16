import { Component, computed, effect, inject, input, output } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { interval, map, startWith, switchMap, takeWhile } from 'rxjs';
import { I18n } from '../../../../core/i18n/i18n';
import { remainingSeconds } from '../../../../domain/rules/seat-hold';

/** Screen reader users hear one warning when this many seconds are left. */
export const WARNING_AT_SECONDS = 30;

/**
 * Shows how long a seat hold has left. The ticking is an RxJS stream because it is
 * time-based: every new `expiresAt` switches to a fresh interval, which cancels the old
 * one, so an earlier hold can never fire `expired` late.
 * The visible timer is a `role="timer"` (not announced on every tick); a single polite
 * live region speaks only twice: at the warning threshold and when the hold ends.
 */
@Component({
  selector: 'app-hold-countdown',
  template: `
    <p class="hold" [class.urgent]="urgent()">
      <span>{{ i18n.t('seats.hold.label', { seat: seatId() }) }}</span>
      <span
        class="time"
        role="timer"
        [attr.aria-label]="i18n.t('seats.hold.timerLabel', { seat: seatId() })"
        >{{ display() }}</span
      >
    </p>
    <p class="visually-hidden" role="status">{{ announcement() }}</p>
  `,
  styles: `
    .hold {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--space-2) var(--space-3);
      margin: 0;
    }
    .time {
      font-family: var(--font-mono);
      font-size: var(--text-lg);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .urgent .time::before {
      content: '⚠ ';
    }
  `,
})
export class HoldCountdown {
  protected readonly i18n = inject(I18n);

  readonly seatId = input.required<string>();
  /** Epoch milliseconds when the server releases the seat. */
  readonly expiresAt = input.required<number>();
  readonly expired = output<void>();

  /** Whole seconds left, or null before the first tick. */
  private readonly seconds = toSignal(
    toObservable(this.expiresAt).pipe(
      switchMap((expiresAt) =>
        interval(1000).pipe(
          startWith(0),
          map(() => remainingSeconds(expiresAt, Date.now())),
          // Include the final 0, then complete: no ticks after the hold is over.
          takeWhile((seconds) => seconds > 0, true),
        ),
      ),
    ),
    { initialValue: null },
  );

  protected readonly display = computed(() => formatMinutesSeconds(this.seconds() ?? 0));
  protected readonly urgent = computed(() => (this.seconds() ?? Infinity) <= WARNING_AT_SECONDS);

  /** Constant text per phase, so the live region changes (and speaks) only twice. */
  protected readonly announcement = computed(() => {
    const seconds = this.seconds();
    const seat = this.seatId();
    if (seconds === null || seconds > WARNING_AT_SECONDS) return '';
    if (seconds === 0) return this.i18n.t('seats.hold.expired', { seat });
    return this.i18n.t('seats.hold.warning', { seat, seconds: WARNING_AT_SECONDS });
  });

  constructor() {
    // `seconds` reaches 0 once per hold, and a signal only notifies on change.
    effect(() => {
      if (this.seconds() === 0) {
        this.expired.emit();
      }
    });
  }
}

export function formatMinutesSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
