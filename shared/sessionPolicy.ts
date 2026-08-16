/**
 * Session lifetime policy shared between server and client.
 *
 * Sessions are capped at 30 days regardless of the expiry signed into the
 * JWT: tokens issued before this policy shipped carried a one-year expiry,
 * so the server also enforces the cap against the token's `iat` claim.
 */
export const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Error message the client treats as "session over, go to login". */
export const SESSION_TOO_OLD_ERR = "Session expired (10003)";

/**
 * True when the token's issued-at claim sits inside the maximum-age window.
 * A missing/invalid `iat` passes through so verification never fails harder
 * than the signed expiry alone would.
 */
export function isSessionWithinMaxAge(
  iatSeconds: unknown,
  nowMs: number = Date.now(),
): boolean {
  if (typeof iatSeconds !== "number" || !Number.isFinite(iatSeconds)) {
    return true;
  }
  return nowMs - iatSeconds * 1000 <= SESSION_MAX_AGE_MS;
}
