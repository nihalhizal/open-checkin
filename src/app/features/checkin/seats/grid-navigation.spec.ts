import { buildCabin } from '../../../domain/rules/cabin';
import { nextSeatId } from './grid-navigation';

const cabin = buildCabin({
  firstRow: 1,
  lastRow: 20,
  columns: ['A', 'B', 'C', 'D', 'E', 'F'],
  aisleAfter: ['C'],
  exitRows: [],
  extraLegroomRows: [],
  overWingRows: { from: 8, to: 12 },
});

const move = (from: string, key: string, modifiers = {}) =>
  nextSeatId(cabin, from, { key, ...modifiers });

describe('nextSeatId', () => {
  it('moves across the aisle with left and right arrows', () => {
    expect(move('5C', 'ArrowRight')).toBe('5D');
    expect(move('5D', 'ArrowLeft')).toBe('5C');
  });

  it('moves between rows with up and down arrows', () => {
    expect(move('5C', 'ArrowDown')).toBe('6C');
    expect(move('5C', 'ArrowUp')).toBe('4C');
  });

  it('stops at the edges instead of wrapping', () => {
    expect(move('1A', 'ArrowUp')).toBe('1A');
    expect(move('1A', 'ArrowLeft')).toBe('1A');
    expect(move('20F', 'ArrowDown')).toBe('20F');
    expect(move('20F', 'ArrowRight')).toBe('20F');
  });

  it('jumps five rows with page keys and stops at the first and last row', () => {
    expect(move('5B', 'PageDown')).toBe('10B');
    expect(move('18B', 'PageDown')).toBe('20B');
    expect(move('3B', 'PageUp')).toBe('1B');
  });

  it('goes to the start or end of the row with Home and End', () => {
    expect(move('7C', 'Home')).toBe('7A');
    expect(move('7C', 'End')).toBe('7F');
  });

  it('goes to the first or last seat of the cabin with Ctrl or Cmd', () => {
    expect(move('7C', 'Home', { ctrlKey: true })).toBe('1A');
    expect(move('7C', 'End', { metaKey: true })).toBe('20F');
  });

  it('ignores other keys and unknown seats', () => {
    expect(move('7C', 'Enter')).toBeNull();
    expect(move('99Z', 'ArrowDown')).toBeNull();
  });
});
