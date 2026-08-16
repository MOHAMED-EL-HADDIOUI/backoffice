import { eq, lt } from "drizzle-orm";
import { revokedSessions } from "../../drizzle/schema";
import { getDb } from "../db";

/**
 * Session revocation, persisted in the `revokedSessions` table so a logout
 * survives restarts and applies to every instance. Tombstones carry the
 * revoked token's own expiry so they can be pruned once useless — a revoked
 * token can never be valid past its `exp` anyway.
 *
 * Fail-closed contract: if the database is unavailable, a session WITH a jti
 * is treated as revoked (deny) rather than letting a leaked token ride.
 * Tokens without a jti predate revocation and cannot be revoked; they expire
 * through the `iat`-based 30-day cap in shared/sessionPolicy.ts.
 */

/** Mark a freshly issued session as live. Best-effort: a stale tombstone
 * left behind only costs one re-login; a crash here must not block login. */
export async function rememberSession(sessionId: string): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;
    await db
      .delete(revokedSessions)
      .where(eq(revokedSessions.jti, sessionId));
  } catch (error) {
    console.warn("[sessions] rememberSession failed", error);
  }
}

/** Revoke a session (called on logout). Best-effort: if the insert fails the
 * in-flight token still expires through its JWT `exp` and the iat cap. */
export async function revokeSession(
  sessionId: string | undefined,
  expUnix: number | undefined
): Promise<void> {
  if (!sessionId) return;
  try {
    const db = await getDb();
    if (!db) return;
    await db.insert(revokedSessions).values({
      jti: sessionId,
      expiresAt: new Date(
        typeof expUnix === "number" && Number.isFinite(expUnix)
          ? expUnix * 1000
          : Date.now()
      ),
    });
    // Opportunistic prune keeps the table from growing unboundedly.
    await db
      .delete(revokedSessions)
      .where(lt(revokedSessions.expiresAt, new Date()))
      .catch(() => {});
  } catch (error) {
    console.warn("[sessions] revokeSession failed", error);
  }
}

/**
 * True unless the session was revoked. Fail closed: no database → revoked.
 * Tokens without a jti return true — they cannot be revoked by design and
 * their lifetime is bounded by the iat-based max-age check upstream.
 */
export async function isSessionLive(
  sessionId: string | undefined
): Promise<boolean> {
  if (!sessionId) return true;
  const db = await getDb();
  if (!db) return false;
  try {
    const [row] = await db
      .select({ id: revokedSessions.id })
      .from(revokedSessions)
      .where(eq(revokedSessions.jti, sessionId))
      .limit(1);
    return !row;
  } catch (error) {
    // DB error on the revocation check must deny, not allow.
    console.warn("[sessions] isSessionLive failed closed", error);
    return false;
  }
}
