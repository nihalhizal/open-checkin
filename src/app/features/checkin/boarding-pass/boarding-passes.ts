import { DOCUMENT, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BRAND } from '../../../core/brand/brand-config';
import { I18n } from '../../../core/i18n/i18n';
import { boardingCode } from '../../../domain/rules/boarding';
import { CheckinStore } from '../checkin-store';

/** The last screen: one printable boarding pass per seated passenger. */
@Component({
  selector: 'app-boarding-passes',
  imports: [RouterLink],
  templateUrl: './boarding-passes.html',
  styleUrl: './boarding-passes.scss',
})
export class BoardingPasses {
  protected readonly i18n = inject(I18n);
  protected readonly brand = inject(BRAND);
  private readonly store = inject(CheckinStore);
  private readonly document = inject(DOCUMENT);

  protected readonly flight = computed(() => this.store.booking()?.flight ?? null);

  protected readonly passes = computed(() => {
    const booking = this.store.booking();
    if (!booking) return [];
    const { flight } = booking;
    const name = (id: string | undefined) => {
      const passenger = booking.passengers.find((p) => p.id === id);
      return passenger ? `${passenger.firstName} ${passenger.lastName}` : '';
    };
    return this.store.boardingPasses().map((pass) => ({
      pass,
      name: name(pass.passengerId),
      infantName: pass.infantId ? name(pass.infantId) : null,
      date: this.i18n.formatDate(flight.departureUtc, flight.origin.timeZone),
      boarding: this.i18n.formatTime(pass.boardingUtc, flight.origin.timeZone),
      departs: this.i18n.formatTime(flight.departureUtc, flight.origin.timeZone),
      code: boardingCode(booking.reference, flight.number, pass.seatId, pass.sequence),
      reference: booking.reference,
    }));
  });

  protected print(): void {
    this.document.defaultView?.print();
  }
}
