type RateLimitConfig = {
  key: string;
  limit: number;
  windowMs: number;
};

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

type RateLimitResult =
  | { allowed: true; remaining: number; retryAfterSeconds: number }
  | { allowed: false; remaining: 0; retryAfterSeconds: number };

const rateLimitStore = new Map<string, RateLimitEntry>();

const toRetryAfterSeconds = (resetAt: number, now: number) =>
  Math.max(1, Math.ceil((resetAt - now) / 1000));

const pruneExpiredEntries = (now: number) => {
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
};

export const getRateLimitKey = (pathname: string, clientId: string) => `${pathname}:${clientId}`;

export function checkRateLimit(config: RateLimitConfig, now = Date.now()): RateLimitResult {
  pruneExpiredEntries(now);

  const existing = rateLimitStore.get(config.key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + config.windowMs;
    rateLimitStore.set(config.key, { count: 1, resetAt });

    return {
      allowed: true,
      remaining: Math.max(0, config.limit - 1),
      retryAfterSeconds: toRetryAfterSeconds(resetAt, now),
    };
  }

  if (existing.count >= config.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: toRetryAfterSeconds(existing.resetAt, now),
    };
  }

  existing.count += 1;
  rateLimitStore.set(config.key, existing);

  return {
    allowed: true,
    remaining: Math.max(0, config.limit - existing.count),
    retryAfterSeconds: toRetryAfterSeconds(existing.resetAt, now),
  };
}

export function resetRateLimitStore() {
  rateLimitStore.clear();
}
