import { allSeats, buildCabin, findSeat, seatPosition } from './cabin';

const COLUMNS = ['A', 'B', 'C', 'D', 'E', 'F'];

describe('seatPosition', () => {
  it.each([
    ['A', 'window'],
    ['B', 'middle'],
    ['C', 'aisle'],
    ['D', 'aisle'],
    ['E', 'middle'],
    ['F', 'window'],
  ])('puts %s at the %s', (column, position) => {
    expect(seatPosition(column, COLUMNS, ['C'])).toBe(position);
  });
});

describe('buildCabin', () => {
  const cabin = buildCabin({
    firstRow: 1,
    lastRow: 14,
    columns: COLUMNS,
    aisleAfter: ['C'],
    exitRows: [12, 13],
    extraLegroomRows: [1],
    overWingRows: { from: 10, to: 14 },
  });

  it('creates one seat per row and column', () => {
    expect(cabin.rows).toHaveLength(14);
    expect(allSeats(cabin)).toHaveLength(84);
    expect(cabin.rows[0]?.seats.map((s) => s.id)).toEqual(['1A', '1B', '1C', '1D', '1E', '1F']);
  });

  it('marks exit rows, which always have extra legroom', () => {
    expect(findSeat(cabin, '12C')).toMatchObject({ exitRow: true, extraLegroom: true });
    expect(findSeat(cabin, '1A')).toMatchObject({ exitRow: false, extraLegroom: true });
    expect(findSeat(cabin, '5A')).toMatchObject({ exitRow: false, extraLegroom: false });
  });

  it('marks rows over the wing', () => {
    expect(cabin.rows.filter((row) => row.overWing).map((row) => row.number)).toEqual([
      10, 11, 12, 13, 14,
    ]);
  });

  it('returns undefined for an unknown seat', () => {
    expect(findSeat(cabin, '40A')).toBeUndefined();
  });
});
