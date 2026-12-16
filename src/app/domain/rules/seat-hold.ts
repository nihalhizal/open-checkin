/**
 * Simplified seat hold rules: the server keeps a seat for a passenger for a fixed time.
 * Real systems also extend holds on activity and release them on logout.
 */

/** How long the mock server keeps a seat before releasing it again. */
export const HOLD_DURATION_MS = 3 * 60 * 1000;

/** Whole seconds left on a hold, rounded up and never negative. */
export function remainingSeconds(expiresAtMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000));
}

export function isHoldExpired(expiresAtMs: number, nowMs: number): boolean {
  return expiresAtMs <= nowMs;
}
