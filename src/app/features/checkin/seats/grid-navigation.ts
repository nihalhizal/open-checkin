import { CabinLayout } from '../../../domain/models';

export interface GridKey {
  readonly key: string;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
}

/** Rows moved by Page Up / Page Down. */
export const PAGE_ROWS = 5;

/**
 * Keyboard model of the ARIA grid pattern for the seat map. Returns the seat to focus next,
 * or null when the key is not a navigation key. Movement stops at the edges (no wrapping),
 * and the aisle is skipped because it is not a cell.
 */
export function nextSeatId(cabin: CabinLayout, currentId: string, key: GridKey): string | null {
  const rowIndex = cabin.rows.findIndex((row) => row.seats.some((seat) => seat.id === currentId));
  const row = cabin.rows[rowIndex];
  if (!row) return null;
  const colIndex = row.seats.findIndex((seat) => seat.id === currentId);
  const lastRow = cabin.rows.length - 1;
  const lastCol = row.seats.length - 1;
  const toGridEdge = key.ctrlKey || key.metaKey;

  const target = ((): [number, number] | null => {
    switch (key.key) {
      case 'ArrowLeft':
        return [rowIndex, colIndex - 1];
      case 'ArrowRight':
        return [rowIndex, colIndex + 1];
      case 'ArrowUp':
        return [rowIndex - 1, colIndex];
      case 'ArrowDown':
        return [rowIndex + 1, colIndex];
      case 'PageUp':
        return [rowIndex - PAGE_ROWS, colIndex];
      case 'PageDown':
        return [rowIndex + PAGE_ROWS, colIndex];
      case 'Home':
        return toGridEdge ? [0, 0] : [rowIndex, 0];
      case 'End':
        return toGridEdge ? [lastRow, lastCol] : [rowIndex, lastCol];
      default:
        return null;
    }
  })();
  if (!target) return null;

  const [r, c] = target;
  const clampedRow = cabin.rows[Math.min(Math.max(r, 0), lastRow)];
  const seats = clampedRow?.seats ?? [];
  return seats[Math.min(Math.max(c, 0), seats.length - 1)]?.id ?? currentId;
}
