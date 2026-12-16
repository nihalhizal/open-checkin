export interface BackoffPolicy {
  readonly initialDelayMs: number;
  readonly maxDelayMs: number;
  /** Give up and report "offline" after this many failed attempts in a row. */
  readonly maxAttempts: number;
  /** Returns a number in [0, 1). Injected so tests are deterministic. */
  readonly random: () => number;
}

/**
 * Exponential backoff with "equal jitter": half of the delay is fixed, the other half is
 * random, so many clients that lost the connection at once do not reconnect in lockstep.
 * @param attempt 1 for the first retry
 */
export function backoffDelay(attempt: number, policy: BackoffPolicy): number {
  const exponential = policy.initialDelayMs * 2 ** (attempt - 1);
  const capped = Math.min(exponential, policy.maxDelayMs);
  return Math.round(capped / 2 + (capped / 2) * policy.random());
}
