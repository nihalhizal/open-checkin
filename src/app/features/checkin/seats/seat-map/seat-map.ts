import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { I18n } from '../../../../core/i18n/i18n';
import { MessageKey } from '../../../../core/i18n/messages/en';
import { CabinLayout, CabinRow, Seat } from '../../../../domain/models';
import { isFree } from '../../../../domain/rules/seat-pricing';
import { nextSeatId } from '../grid-navigation';
import { SeatView, initials, isSelectable } from '../seat-view';

/** What a seat shows: an icon or short text (decorative) and its full accessible name. */
interface SeatCell {
  readonly view: SeatView;
  readonly glyph: string;
  readonly label: string;
  readonly selectable: boolean;
}

interface RowCells {
  readonly row: CabinRow;
  /** Seats grouped by aisle, left to right. The row header sits in the first aisle. */
  readonly groups: readonly (readonly SeatCell[])[];
}

/**
 * The cabin drawn as an ARIA grid. One seat is in the tab order at a time (roving
 * tabindex); arrow keys move between seats. Every seat is a button whose name says
 * everything a sighted user sees: position, features, price and state.
 * Presentational: it does not know about holds or the API, it only reports choices.
 */
@Component({
  selector: 'app-seat-map',
  templateUrl: './seat-map.html',
  styleUrl: './seat-map.scss',
})
export class SeatMap {
  protected readonly i18n = inject(I18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly cabin = input.required<CabinLayout>();
  readonly views = input.required<ReadonlyMap<string, SeatView>>();
  readonly flightNumber = input.required<string>();
  readonly seatChosen = output<string>();
  readonly seatFocused = output<string>();

  private readonly focusedId = signal<string | null>(null);

  /** The seat that is reachable with Tab: the focused one, else the own seat, else a free one. */
  protected readonly activeId = computed(() => {
    const views = this.views();
    const focused = this.focusedId();
    if (focused && views.has(focused)) return focused;
    const all = [...views.values()];
    const start =
      all.find((view) => view.state.kind === 'mine') ?? all.find(isSelectable) ?? all[0];
    return start?.seat.id ?? null;
  });

  protected readonly rows = computed<readonly RowCells[]>(() => {
    const cabin = this.cabin();
    const views = this.views();
    return cabin.rows.map((row) => ({
      row,
      groups: splitByAisle(row.seats, cabin.aisleAfter).map((seats) =>
        seats.flatMap((seat) => {
          const view = views.get(seat.id);
          return view ? [this.cell(view)] : [];
        }),
      ),
    }));
  });

  protected readonly headerGroups = computed(() =>
    splitByAisle(
      this.cabin().columns.map((column) => ({ column })),
      this.cabin().aisleAfter,
      (item) => item.column,
    ),
  );

  /** A real price from this map for the legend, so it shows the right currency. */
  protected readonly paidSample = computed(() => {
    const paid = [...this.views().values()].find((view) => !isFree(view.price));
    return paid ? this.i18n.formatMoneyShort(paid.price) : '¤';
  });

  protected onKeydown(event: KeyboardEvent, seatId: string): void {
    const next = nextSeatId(this.cabin(), seatId, event);
    if (!next) return;
    event.preventDefault();
    this.focusedId.set(next);
    this.host.nativeElement.querySelector<HTMLElement>(`[data-seat="${next}"]`)?.focus();
  }

  protected onFocus(seatId: string): void {
    this.focusedId.set(seatId);
    this.seatFocused.emit(seatId);
  }

  protected choose(cell: SeatCell): void {
    // Unavailable seats stay focusable (aria-disabled) so their reason can be read.
    if (cell.selectable) {
      this.seatChosen.emit(cell.view.seat.id);
    }
  }

  private cell(view: SeatView): SeatCell {
    return {
      view,
      glyph: seatGlyph(view, this.i18n),
      label: describeSeat(view, this.i18n),
      selectable: isSelectable(view),
    };
  }
}

/** The full spoken description of a seat; also shown next to the map for the focused seat. */
export function describeSeat(view: SeatView, i18n: I18n): string {
  const { seat, state, price } = view;
  const t = i18n.t;
  const priceText = isFree(price) ? t('seats.price.included') : i18n.formatMoneyShort(price);
  const stateText = (() => {
    switch (state.kind) {
      case 'mine':
        return t('seats.state.mine', { name: fullName(state.passenger) });
      case 'companion':
        return t('seats.state.companion', { name: fullName(state.passenger) });
      case 'occupied':
        return t('seats.state.occupied');
      case 'restricted':
        return t(`seats.reason.${state.reason}` satisfies MessageKey);
      case 'available':
        return t('seats.state.available');
    }
  })();
  return [
    t('seats.seat.name', { seat: seat.id }),
    t(`seats.position.${seat.position}` satisfies MessageKey),
    ...(seat.exitRow ? [t('seats.feature.exitRow')] : []),
    ...(seat.extraLegroom ? [t('seats.feature.extraLegroom')] : []),
    priceText,
    stateText,
  ].join(', ');
}

function seatGlyph(view: SeatView, i18n: I18n): string {
  const { state, price } = view;
  switch (state.kind) {
    case 'mine':
    case 'companion':
      return initials(state.passenger);
    case 'occupied':
      return '×';
    case 'restricted':
      return '⊘';
    case 'available':
      return isFree(price) ? '' : i18n.formatMoneyShort(price);
  }
}

function fullName(passenger: { firstName: string; lastName: string }): string {
  return `${passenger.firstName} ${passenger.lastName}`;
}

function splitByAisle<T>(
  items: readonly T[],
  aisleAfter: readonly string[],
  columnOf: (item: T) => string = (item) => (item as Seat).column,
): T[][] {
  const groups: T[][] = [[]];
  for (const item of items) {
    groups[groups.length - 1]!.push(item);
    if (aisleAfter.includes(columnOf(item))) groups.push([]);
  }
  return groups.filter((group) => group.length > 0);
}
