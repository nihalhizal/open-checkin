import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { BRAND } from '../../../core/brand/brand-config';
import { I18n } from '../../../core/i18n/i18n';
import { MessageKey } from '../../../core/i18n/messages/en';
import { ApiErrorBody } from '../../../data/api-contract';
import { BookingApi, toApiFailure } from '../../../data/booking-api';
import { Passenger } from '../../../domain/models';
import { choicePrices } from '../../../domain/rules/seat-assignment';
import { isFree, sumPrices } from '../../../domain/rules/seat-pricing';
import { CheckinStore } from '../checkin-store';
import { FlightSummary } from '../passengers/flight-summary';
import { HoldCountdown } from '../seats/hold-countdown/hold-countdown';

type SubmitProblem = 'failed' | 'offline' | 'no-seats';

const PROBLEM_MESSAGES: Record<SubmitProblem, MessageKey> = {
  failed: 'review.failed',
  offline: 'review.offline',
  'no-seats': 'review.noSeatsLeft',
};

/**
 * Last step before boarding passes: shows every passenger with their seat and price,
 * asks for the dangerous goods statement and confirms check-in with the server.
 * Seat holds keep counting down here; if one runs out, check-in waits for a new seat.
 */
@Component({
  selector: 'app-review',
  imports: [RouterLink, FormField, FlightSummary, HoldCountdown],
  templateUrl: './review.html',
  styleUrl: './review.scss',
})
export class Review {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(CheckinStore);
  private readonly brand = inject(BRAND);
  private readonly api = inject(BookingApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly rows = computed(() => {
    const choices = this.store.seatChoices();
    const selected = this.store.selectedPassengers();
    return this.store.seatPassengers().map((passenger) => {
      const choice = choices.get(passenger.id);
      const infant = selected.find((p) => p.accompanyingAdultId === passenger.id);
      return {
        passenger,
        name: fullName(passenger),
        type: this.i18n.t(`passengers.type.${passenger.type}` satisfies MessageKey),
        hold: choice?.kind === 'seat' ? choice.hold : null,
        expiresAt: choice?.kind === 'seat' ? Date.parse(choice.hold.expiresAtUtc) : 0,
        price:
          choice?.kind === 'seat'
            ? isFree(choice.price)
              ? this.i18n.t('review.priceIncluded')
              : this.i18n.formatMoney(choice.price)
            : null,
        random: choice?.kind === 'random',
        infantName: infant ? fullName(infant) : null,
      };
    });
  });

  protected readonly total = computed(() =>
    sumPrices(choicePrices(this.store.seatChoices()), this.brand.currency),
  );

  protected readonly expiredText = computed(() => {
    const missing = this.store.passengersWithoutSeat();
    return missing.length > 0
      ? this.i18n.t('review.holdExpired', { names: missing.map(fullName).join(', ') })
      : null;
  });

  protected readonly problem = signal<SubmitProblem | null>(null);
  protected readonly problemText = computed(() => {
    const problem = this.problem();
    return problem ? this.i18n.t(PROBLEM_MESSAGES[problem]) : null;
  });

  private readonly declaration = signal({ dangerousGoods: false });
  protected readonly declarationForm = form(this.declaration, (path) => {
    validate(path.dangerousGoods, ({ value }) =>
      value()
        ? undefined
        : { kind: 'declarationRequired', message: this.i18n.t('review.declarationRequired') },
    );
  });

  protected holdExpired(passengerId: string): void {
    this.store.clearSeatChoice(passengerId);
  }

  protected confirm(event: Event): void {
    event.preventDefault();
    if (this.expiredText()) return;
    void submit(this.declarationForm, {
      action: async () => {
        this.problem.set(null);
        const booking = this.store.booking();
        if (!booking) return undefined;
        try {
          const response = await firstValueFrom(
            this.api.checkIn(booking.reference, {
              passengerIds: this.store.selectedPassengers().map((p) => p.id),
              randomSeatPassengerIds: [...this.store.seatChoices()]
                .filter(([, choice]) => choice.kind === 'random')
                .map(([id]) => id),
            }),
          );
          this.store.completeCheckIn(response.booking, response.boardingPasses);
          await this.router.navigate(['../boarding-pass'], { relativeTo: this.route });
        } catch (error) {
          this.handleFailure(error);
        }
        return undefined;
      },
      onInvalid: () => this.declarationForm.dangerousGoods().focusBoundControl(),
    });
  }

  private handleFailure(error: unknown): void {
    switch (toApiFailure(error)) {
      case 'expired': {
        // The server says whose hold ran out; that passenger needs a new seat.
        const body = (error as HttpErrorResponse).error as ApiErrorBody;
        if (body.field) this.store.clearSeatChoice(body.field);
        return;
      }
      case 'conflict':
        this.problem.set('no-seats');
        return;
      case 'network':
        this.problem.set('offline');
        return;
      default:
        this.problem.set('failed');
    }
  }
}

function fullName(passenger: Passenger): string {
  return `${passenger.firstName} ${passenger.lastName}`;
}
