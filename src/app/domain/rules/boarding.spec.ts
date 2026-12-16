import { CabinLayout } from '../models';
import {
  assignRandomSeats,
  boardingCode,
  boardingGroup,
  boardingTimeUtc,
  randomSeatCandidates,
} from './boarding';
import { buildCabin } from './cabin';

const cabin: CabinLayout = buildCabin({
  firstRow: 1,
  lastRow: 30,
  columns: ['A', 'B', 'C', 'D', 'E', 'F'],
  aisleAfter: ['C'],
  exitRows: [12, 13],
  extraLegroomRows: [1, 2, 3],
  overWingRows: { from: 10, to: 16 },
});

describe('boardingTimeUtc', () => {
  it('starts boarding 40 minutes before departure', () => {
    expect(boardingTimeUtc('2026-12-20T08:15:00.000Z')).toBe('2026-12-20T07:35:00.000Z');
  });

  it('crosses midnight correctly', () => {
    expect(boardingTimeUtc('2026-12-20T00:10:00Z')).toBe('2026-12-19T23:30:00.000Z');
  });

  it('rejects text that is not an instant', () => {
    expect(() => boardingTimeUtc('tomorrow')).toThrow();
  });
});

describe('boardingGroup', () => {
  it('boards the back of the cabin first', () => {
    expect(boardingGroup(cabin, 30)).toBe(1);
    expect(boardingGroup(cabin, 21)).toBe(1);
    expect(boardingGroup(cabin, 20)).toBe(2);
    expect(boardingGroup(cabin, 11)).toBe(2);
    expect(boardingGroup(cabin, 10)).toBe(3);
    expect(boardingGroup(cabin, 1)).toBe(3);
  });
});

describe('randomSeatCandidates', () => {
  it('only offers free standard seats', () => {
    const taken = new Set(['20A', '20B']);
    const candidates = randomSeatCandidates(cabin, (id) => !taken.has(id));
    const ids = candidates.map((s) => s.id);

    expect(ids).not.toContain('20A');
    expect(ids).not.toContain('12C'); // exit row
    expect(ids).not.toContain('2A'); // extra legroom
    expect(ids).toContain('20C');
    expect(candidates.every((s) => !s.exitRow && !s.extraLegroom)).toBe(true);
  });
});

describe('assignRandomSeats', () => {
  const candidates = randomSeatCandidates(cabin, () => true).slice(0, 4);

  it('gives every passenger a different seat', () => {
    const seats = assignRandomSeats(candidates, 4, () => 0)!;
    expect(new Set(seats.map((s) => s.id)).size).toBe(4);
  });

  it('uses the random source to pick', () => {
    const last = assignRandomSeats(candidates, 1, () => 0.99)!;
    expect(last[0]).toBe(candidates[3]);
  });

  it('reports when there are not enough free seats', () => {
    expect(assignRandomSeats(candidates, 5, Math.random)).toBeNull();
  });
});

describe('boardingCode', () => {
  it('joins booking, flight, seat and a padded sequence number', () => {
    expect(boardingCode('ORV9CF', 'OV 402', '12C', 41)).toBe('ORV9CF OV402 12C 041');
  });
});
