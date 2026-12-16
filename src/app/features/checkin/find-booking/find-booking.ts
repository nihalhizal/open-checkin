import { Component, ElementRef, afterRenderEffect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormField, form, pattern, required, submit } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, catchError, map, of, startWith, switchMap, tap } from 'rxjs';
import { BRAND } from '../../../core/brand/brand-config';
import { I18n } from '../../../core/i18n/i18n';
import { MessageKey } from '../../../core/i18n/messages/en';
import { BookingLookupRequest } from '../../../data/api-contract';
import { ApiFailure, BookingApi, toApiFailure } from '../../../data/booking-api';
import { normalizeBookingReference } from '../../../domain/rules/booking-lookup';
import { CheckinStore } from '../checkin-store';

type LookupState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly failure: ApiFailure };

const FAILURE_MESSAGES: Record<ApiFailure, MessageKey> = {
  'not-found': 'errors.bookingNotFound',
  // Lookup has no validation errors on the server; treat one as a generic failure.
  invalid: 'errors.server',
  conflict: 'errors.server',
  expired: 'errors.server',
  server: 'errors.server',
  network: 'errors.network',
};

@Component({
  selector: 'app-find-booking',
  imports: [FormField],
  templateUrl: './find-booking.html',
  styleUrl: './find-booking.scss',
})
export class FindBooking {
  protected readonly brand = inject(BRAND);
  protected readonly i18n = inject(I18n);
  private readonly api = inject(BookingApi);
  private readonly store = inject(CheckinStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly alert = viewChild<ElementRef<HTMLElement>>('alert');

  protected readonly model = signal({ reference: '', lastName: '' });

  protected readonly lookupForm = form(this.model, (path) => {
    const t = this.i18n.t;
    required(path.reference, {
      message: () => t('validation.referenceRequired'),
    });
    pattern(path.reference, /^\s*[A-Za-z0-9]{6}\s*$/, {
      message: () => t('validation.bookingReference'),
    });
    required(path.lastName, {
      message: () => t('validation.lastNameRequired'),
    });
  });

  /**
   * Each submit pushes a request. switchMap cancels a lookup that is still in flight
   * when a new one starts, so a slow old response can never overwrite a newer one.
   */
  private readonly lookups = new Subject<BookingLookupRequest>();
  private lastRequest: BookingLookupRequest | null = null;

  protected readonly state = toSignal(
    this.lookups.pipe(switchMap((request) => this.runLookup(request))),
    { initialValue: { status: 'idle' } as LookupState },
  );

  constructor() {
    // Move focus to the error once it is on screen, so keyboard and screen reader
    // users land on the message instead of staying on the submit button.
    afterRenderEffect(() => {
      if (this.state().status === 'error') {
        this.alert()?.nativeElement.focus();
      }
    });
  }

  protected failureMessage(failure: ApiFailure): string {
    return this.i18n.t(FAILURE_MESSAGES[failure]);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    void submit(this.lookupForm, {
      action: async () => {
        const { reference, lastName } = this.model();
        this.search({
          airline: this.brand.id,
          reference: normalizeBookingReference(reference),
          lastName: lastName.trim(),
        });
        return undefined;
      },
      onInvalid: () => this.focusFirstInvalidField(),
    });
  }

  protected useDemoBooking(reference: string, lastName: string): void {
    this.model.set({ reference, lastName });
  }

  protected retry(): void {
    if (this.lastRequest) {
      this.search(this.lastRequest);
    }
  }

  private search(request: BookingLookupRequest): void {
    this.lastRequest = request;
    this.lookups.next(request);
  }

  private runLookup(request: BookingLookupRequest): Observable<LookupState> {
    return this.api.lookup(request).pipe(
      tap((booking) => {
        this.store.startSession(booking);
        void this.router.navigate(['../passengers'], { relativeTo: this.route });
      }),
      // While navigation happens the button keeps showing the loading state.
      map((): LookupState => ({ status: 'loading' })),
      catchError((error: unknown) =>
        of<LookupState>({ status: 'error', failure: toApiFailure(error) }),
      ),
      startWith<LookupState>({ status: 'loading' }),
    );
  }

  private focusFirstInvalidField(): void {
    const firstInvalid = [this.lookupForm.reference, this.lookupForm.lastName].find((field) =>
      field().invalid(),
    );
    firstInvalid?.().focusBoundControl();
  }
}
