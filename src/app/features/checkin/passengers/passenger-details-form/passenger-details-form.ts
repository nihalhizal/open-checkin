import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { I18n } from '../../../../core/i18n/i18n';
import { ApiErrorBody } from '../../../../data/api-contract';
import { BookingApi, toApiFailure } from '../../../../data/booking-api';
import { Flight, Passenger } from '../../../../domain/models';
import {
  DOCUMENT_NUMBER_PATTERN,
  isValidOnDeparture,
  normalizeDocumentNumber,
} from '../../../../domain/rules/travel-document';

/** Nationalities offered in the demo. Names come from Intl.DisplayNames in the active language. */
const NATIONALITIES = ['TR', 'DE', 'NL', 'GB', 'FR', 'IT', 'ES', 'AT', 'CH', 'BE', 'SE', 'US'];

interface DocumentModel {
  number: string;
  nationality: string;
  expiryDate: string;
}

/**
 * Collects missing passport details for one passenger and saves them.
 * Validation rules come from domain/rules/travel-document; the server validates again,
 * and its field errors are shown on the matching input.
 */
@Component({
  selector: 'app-passenger-details-form',
  imports: [FormField],
  templateUrl: './passenger-details-form.html',
  styleUrl: './passenger-details-form.scss',
})
export class PassengerDetailsForm {
  protected readonly i18n = inject(I18n);
  private readonly api = inject(BookingApi);

  readonly passenger = input.required<Passenger>();
  readonly bookingReference = input.required<string>();
  readonly flight = input.required<Flight>();
  readonly saved = output<Passenger>();

  protected readonly fullName = computed(
    () => `${this.passenger().firstName} ${this.passenger().lastName}`,
  );
  /** Prefix for element ids, unique per passenger. */
  protected readonly idPrefix = computed(() => `doc-${this.passenger().id}`);
  protected readonly departureDate = computed(() =>
    this.i18n.formatDate(this.flight().departureUtc, this.flight().origin.timeZone),
  );
  protected readonly nationalities = computed(() =>
    NATIONALITIES.map((code) => ({ code, name: this.i18n.regionName(code) })).sort((a, b) =>
      a.name.localeCompare(b.name, this.i18n.locale()),
    ),
  );

  protected readonly model = signal<DocumentModel>({ number: '', nationality: '', expiryDate: '' });
  protected readonly saveFailed = signal(false);

  protected readonly detailsForm = form(this.model, (path) => {
    const t = this.i18n.t;
    required(path.number, { message: () => t('validation.numberRequired') });
    validate(path.number, ({ value }) =>
      value() && !DOCUMENT_NUMBER_PATTERN.test(normalizeDocumentNumber(value()))
        ? { kind: 'documentNumber', message: t('validation.numberFormat') }
        : undefined,
    );
    required(path.nationality, { message: () => t('validation.nationalityRequired') });
    required(path.expiryDate, { message: () => t('validation.expiryRequired') });
    validate(path.expiryDate, ({ value }) =>
      value() && !isValidOnDeparture(value(), this.flight().departureUtc)
        ? {
            kind: 'expiresBeforeDeparture',
            message: t('validation.expiryBeforeDeparture', { date: this.departureDate() }),
          }
        : undefined,
    );
  });

  protected onSubmit(event: Event): void {
    event.preventDefault();
    void submit(this.detailsForm, {
      action: async (fields) => {
        this.saveFailed.set(false);
        try {
          const updated = await firstValueFrom(
            this.api.saveDocument(this.bookingReference(), this.passenger().id, {
              ...this.model(),
              number: normalizeDocumentNumber(this.model().number),
            }),
          );
          this.saved.emit(updated);
          return undefined;
        } catch (error) {
          // A server validation error is shown on the field it belongs to.
          if (toApiFailure(error) === 'invalid') {
            const field = ((error as HttpErrorResponse).error as ApiErrorBody).field;
            return {
              kind: 'server',
              message:
                field === 'expiryDate'
                  ? this.i18n.t('validation.expiryBeforeDeparture', { date: this.departureDate() })
                  : this.i18n.t('validation.numberFormat'),
              fieldTree: field === 'expiryDate' ? fields.expiryDate : fields.number,
            };
          }
          this.saveFailed.set(true);
          return undefined;
        }
      },
      onInvalid: () => this.focusFirstInvalidField(),
    });
  }

  private focusFirstInvalidField(): void {
    const { number, nationality, expiryDate } = this.detailsForm;
    [number, nationality, expiryDate]
      .find((field) => field().invalid())?.()
      .focusBoundControl();
  }
}
