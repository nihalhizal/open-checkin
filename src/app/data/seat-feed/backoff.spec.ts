import { BackoffPolicy, backoffDelay } from './backoff';

const policy = (random: number): BackoffPolicy => ({
  initialDelayMs: 1000,
  maxDelayMs: 8000,
  maxAttempts: 5,
  random: () => random,
});

describe('backoffDelay', () => {
  it('doubles the delay on every attempt', () => {
    const delays = [1, 2, 3, 4].map((attempt) => backoffDelay(attempt, policy(1)));
    expect(delays).toEqual([1000, 2000, 4000, 8000]);
  });

  it('never waits longer than the maximum', () => {
    expect(backoffDelay(10, policy(1))).toBe(8000);
  });

  it('keeps at least half of the delay when jitter is applied', () => {
    expect(backoffDelay(3, policy(0))).toBe(2000);
    expect(backoffDelay(3, policy(0.5))).toBe(3000);
  });
});
