import { TRPCError } from "@trpc/server";
import { t } from "./trpc";

type RateLimitOptions = {
  /** Shared bucket namespace — procedures passing the same name share one quota. */
  name: string;
  windowMs: number;
  limit: number;
};

const buckets = new Map<string, { windowStart: number; count: number }>();

/**
 * Per-user fixed-window rate limiter as a tRPC middleware. In-memory only:
 * the quota resets on restart and is per-instance, which is acceptable for a
 * single-instance deployment and still throttles runaway LLM/import abuse.
 */
export function rateLimit({ name, windowMs, limit }: RateLimitOptions) {
  return t.middleware(async ({ ctx, next }) => {
    // Only authenticated procedures carry this limiter, so user.id is safe.
    const user = ctx.user as { id: number | string } | null;
    if (user) {
      const key = `${name}:${user.id}`;
      const now = Date.now();
      const bucket = buckets.get(key);
      if (!bucket || now - bucket.windowStart >= windowMs) {
        buckets.set(key, { windowStart: now, count: 1 });
      } else {
        bucket.count += 1;
        if (bucket.count > limit) {
          const retryAfterSeconds = Math.ceil(
            (bucket.windowStart + windowMs - now) / 1000,
          );
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message: `Trop de requêtes. Réessayez dans ${retryAfterSeconds} s.`,
          });
        }
      }
      // Lazily retire stale buckets so the map does not grow unbounded.
      if (buckets.size > 10_000) {
        buckets.forEach((value, keyToRemove) => {
          if (now - value.windowStart >= windowMs) buckets.delete(keyToRemove);
        });
      }
    }
    return next();
  });
}
