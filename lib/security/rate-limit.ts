type Bucket = {
  timestamps: number[];
};

const globalStore = globalThis as typeof globalThis & {
  __whatthecatRateLimit?: Map<string, Bucket>;
};

const store = globalStore.__whatthecatRateLimit ?? new Map<string, Bucket>();
globalStore.__whatthecatRateLimit = store;

export function checkRateLimit(
  key: string,
  options: { limit?: number; windowMs?: number } = {}
): { allowed: true; remaining: number } | { allowed: false; retryAfterSeconds: number } {
  const limit = options.limit ?? 10;
  const windowMs = options.windowMs ?? 10 * 60 * 1000;
  const now = Date.now();
  const windowStart = now - windowMs;

  const existing = store.get(key) ?? { timestamps: [] };
  const recent = existing.timestamps.filter((ts) => ts > windowStart);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    store.set(key, { timestamps: recent });
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });

  // Occasional cleanup of stale keys
  if (store.size > 500) {
    for (const [entryKey, bucket] of store.entries()) {
      if (bucket.timestamps.every((ts) => ts <= windowStart)) {
        store.delete(entryKey);
      }
    }
  }

  return { allowed: true, remaining: Math.max(0, limit - recent.length) };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
