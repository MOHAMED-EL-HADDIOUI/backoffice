import { SESSION_MAX_AGE_MS } from "@shared/sessionPolicy";

/**
 * Tombstones for sessions revoked via logout. In-memory only: revocations
 * are lost on restart, but the JWT `iat`-based 30-day cap (see
 * shared/sessionPolicy.ts) bounds the exposure of a leaked token anyway.
 */
const revokedSessions = new Map<string, number>();

function pruneRevoked(now: number) {
  // A revoked token can never be valid past the max-age window, so its
  // tombstone can retire too.
  revokedSessions.forEach((revokedAt, sessionId) => {
    if (now - revokedAt > SESSION_MAX_AGE_MS) revokedSessions.delete(sessionId);
  });
}

/** Mark a freshly issued session as live (clears any stale tombstone). */
export function rememberSession(sessionId: string): void {
  revokedSessions.delete(sessionId);
}

/** Revoke a session (called on logout). Tokens without a jti cannot be revoked. */
export function forgetSession(sessionId: string | undefined): void {
  if (!sessionId) return;
  const now = Date.now();
  if (revokedSessions.size > 10_000) pruneRevoked(now);
  revokedSessions.set(sessionId, now);
}

/**
 * True unless the session was revoked. Unknown ids pass through: tokens
 * issued before revocation existed (no jti) and sessions forgotten by a
 * server restart must not mass-logout users.
 */
export function isSessionLive(sessionId: string | undefined): boolean {
  if (!sessionId) return true;
  return !revokedSessions.has(sessionId);
}
