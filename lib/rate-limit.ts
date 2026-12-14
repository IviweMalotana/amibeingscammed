interface Bucket {
  count: number;
  resetAt: number;
}

const globalLimiter = globalThis as typeof globalThis & {
  __aibsRate?: Map<string, Bucket>;
};

function buckets(): Map<string, Bucket> {
  globalLimiter.__aibsRate ??= new Map();
  return globalLimiter.__aibsRate;
}

/**
 * Simple in-memory limiter. It resets per server instance, which is acceptable
 * for a beta and stops casual abuse. Production should use a shared store.
 */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const map = buckets();
  const bucket = map.get(key);

  if (!bucket || bucket.resetAt < now) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return `${scope}:${ip}`;
}
