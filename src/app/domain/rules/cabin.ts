import { CabinLayout, CabinRow, Seat, SeatPosition } from '../models';

/** Description of a single-aisle cabin, used to build fixtures and tests. */
export interface CabinSpec {
  readonly firstRow: number;
  readonly lastRow: number;
  readonly columns: readonly string[];
  readonly aisleAfter: readonly string[];
  readonly exitRows: readonly number[];
  readonly extraLegroomRows: readonly number[];
  readonly overWingRows: { readonly from: number; readonly to: number };
}

export function seatPosition(
  column: string,
  columns: readonly string[],
  aisleAfter: readonly string[],
): SeatPosition {
  const index = columns.indexOf(column);
  if (index === 0 || index === columns.length - 1) {
    return 'window';
  }
  const besideAisle = aisleAfter.includes(column) || aisleAfter.includes(columns[index - 1] ?? '');
  return besideAisle ? 'aisle' : 'middle';
}

export function buildCabin(spec: CabinSpec): CabinLayout {
  const rows: CabinRow[] = [];
  for (let number = spec.firstRow; number <= spec.lastRow; number++) {
    const exitRow = spec.exitRows.includes(number);
    const seats: Seat[] = spec.columns.map((column) => ({
      id: `${number}${column}`,
      row: number,
      column,
      position: seatPosition(column, spec.columns, spec.aisleAfter),
      extraLegroom: exitRow || spec.extraLegroomRows.includes(number),
      exitRow,
    }));
    rows.push({
      number,
      exitRow,
      overWing: number >= spec.overWingRows.from && number <= spec.overWingRows.to,
      seats,
    });
  }
  return { columns: spec.columns, aisleAfter: spec.aisleAfter, rows };
}

export function allSeats(cabin: CabinLayout): readonly Seat[] {
  return cabin.rows.flatMap((row) => row.seats);
}

export function findSeat(cabin: CabinLayout, seatId: string): Seat | undefined {
  return allSeats(cabin).find((seat) => seat.id === seatId);
}
