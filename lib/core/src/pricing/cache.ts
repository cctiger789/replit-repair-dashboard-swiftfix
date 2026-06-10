type CacheEntry<T> = { value: T; expiresAt: number };

const memoryStore = new Map<string, CacheEntry<unknown>>();

interface RedisLike {
  get: (k: string) => Promise<string | null>;
  setex: (k: string, ttl: number, v: string) => Promise<unknown>;
}

let redisClient: RedisLike | null = null;

export async function initQuoteCache(redisUrl?: string): Promise<void> {
  if (!redisUrl) return;
  try {
    const { default: Redis } = await import("ioredis");
    redisClient = new Redis(redisUrl);
  } catch {
    redisClient = null;
  }
}

export async function getCachedQuote<T>(key: string): Promise<T | null> {
  if (redisClient) {
    const raw = await redisClient.get(`quote:${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  }
  const entry = memoryStore.get(key);
  if (!entry || entry.expiresAt < Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value as T;
}

export async function setCachedQuote<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
  if (redisClient) {
    await redisClient.setex(`quote:${key}`, ttlSeconds, JSON.stringify(value));
    return;
  }
  memoryStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export function buildQuoteCacheKey(params: Record<string, string | number>): string {
  return Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("&");
}