import { isHoldExpired, remainingSeconds } from './seat-hold';

describe('remainingSeconds', () => {
  it('rounds partial seconds up so the display never shows 00:00 too early', () => {
    expect(remainingSeconds(10_000, 0)).toBe(10);
    expect(remainingSeconds(10_000, 100)).toBe(10);
    expect(remainingSeconds(10_000, 9_001)).toBe(1);
  });

  it('never goes below zero', () => {
    expect(remainingSeconds(10_000, 10_000)).toBe(0);
    expect(remainingSeconds(10_000, 25_000)).toBe(0);
  });
});

describe('isHoldExpired', () => {
  it('expires exactly at the expiry instant', () => {
    expect(isHoldExpired(10_000, 9_999)).toBe(false);
    expect(isHoldExpired(10_000, 10_000)).toBe(true);
  });
});
