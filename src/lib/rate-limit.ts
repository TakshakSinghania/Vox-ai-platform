type Bucket = { count: number; resetAt: number };

const MAX_TRACKED_VISITORS = 10_000;

/**
 * Fixed-window request limiter. The returned function gives 0 when the request is
 * allowed, or the number of seconds to wait when the visitor is over the limit.
 *
 * shortcut: counts live in this server instance's memory, move them to a shared store
 * (e.g. Redis) when the app runs on many instances and needs one exact limit.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const buckets = new Map<string, Bucket>();

  return (visitor: string, now = Date.now()): number => {
    const bucket = buckets.get(visitor);

    if (bucket && bucket.resetAt > now) {
      if (bucket.count >= limit) return Math.ceil((bucket.resetAt - now) / 1000);
      bucket.count++;
      return 0;
    }

    // Re-inserting keeps the map ordered by age, so the first key is always the oldest.
    buckets.delete(visitor);
    if (buckets.size >= MAX_TRACKED_VISITORS) {
      buckets.delete(buckets.keys().next().value!);
    }
    buckets.set(visitor, { count: 1, resetAt: now + windowMs });
    return 0;
  };
}

/** The visitor's IP. Vercel overwrites this header, so it can't be faked there. */
export function getVisitorIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}
