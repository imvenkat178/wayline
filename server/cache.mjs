// Shared cache for rate limits and provider lookups (ROADMAP G12.2).
//
// Without REDIS_URL the cache lives in this process's memory, which is correct for the single
// instance Wayline runs today. With REDIS_URL every app process shares rate-limit counters and
// provider responses (geocoding, street routes, feeds). If Redis becomes unreachable the cache
// keeps serving from memory so travelers are not locked out, and status() reports the outage so
// the readiness probe takes the instance out of rotation until Redis is back.
import { createClient } from "redis";

export class MemoryCache {
  constructor({ maxEntries = 20000 } = {}) {
    this.maxEntries = maxEntries;
    this.entries = new Map();
  }
  prune(now) {
    if (this.entries.size <= this.maxEntries) return;
    for (const [key, entry] of this.entries) if (entry.expiresAt <= now) this.entries.delete(key);
    while (this.entries.size > this.maxEntries) this.entries.delete(this.entries.keys().next().value);
  }
  async get(key, now = Date.now()) {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }
  async set(key, value, ttlMs, now = Date.now()) {
    this.entries.set(key, { value, expiresAt: now + ttlMs });
    this.prune(now);
  }
  // Fixed-window counter: the first hit opens a window of windowMs, later hits in it add one.
  async hit(key, windowMs, now = Date.now()) {
    let entry = this.entries.get(key);
    if (!entry || entry.expiresAt <= now) {
      entry = { value: 0, expiresAt: now + windowMs };
      this.entries.set(key, entry);
    }
    entry.value += 1;
    this.prune(now);
    return { count: entry.value, resetAt: entry.expiresAt };
  }
  status() {
    return { ok: true, backend: "memory", shared: false };
  }
  async close() {
    this.entries.clear();
  }
}

export class RedisCache {
  constructor({ url, prefix = "wayline:", connectTimeoutMs = 2000, clientFactory = createClient } = {}) {
    this.prefix = prefix;
    this.fallback = new MemoryCache();
    this.ready = false;
    this.lastError = null;
    this.client = clientFactory({
      url,
      // Fail fast instead of queueing commands while disconnected; callers fall back to memory.
      disableOfflineQueue: true,
      socket: { connectTimeout: connectTimeoutMs, reconnectStrategy: (retries) => Math.min(200 * (retries + 1), 5000) },
    });
    this.client.on("error", (error) => {
      this.ready = false;
      this.lastError = error?.message ?? String(error);
    });
    this.client.on("ready", () => {
      this.ready = true;
      this.lastError = null;
    });
    this.client.on("end", () => {
      this.ready = false;
    });
    this.connected = this.client.connect().catch((error) => {
      this.lastError = error?.message ?? String(error);
    });
  }
  async run(command, fallback) {
    if (!this.ready) return fallback();
    try {
      return await command();
    } catch (error) {
      this.lastError = error?.message ?? String(error);
      return fallback();
    }
  }
  get(key) {
    return this.run(
      async () => {
        const raw = await this.client.get(this.prefix + key);
        return raw === null ? undefined : JSON.parse(raw);
      },
      () => this.fallback.get(key),
    );
  }
  set(key, value, ttlMs) {
    return this.run(
      async () => {
        await this.client.set(this.prefix + key, JSON.stringify(value), { expiration: { type: "PX", value: Math.max(1, Math.round(ttlMs)) } });
      },
      () => this.fallback.set(key, value, ttlMs),
    );
  }
  hit(key, windowMs) {
    return this.run(
      async () => {
        const name = this.prefix + key;
        const [count, ttl] = await this.client
          .multi()
          .incr(name)
          .pExpire(name, Math.max(1, Math.round(windowMs)), "NX")
          .pTTL(name)
          .exec()
          .then((replies) => [replies[0], replies[2]]);
        return { count: Number(count), resetAt: Date.now() + Math.max(0, Number(ttl)) };
      },
      () => this.fallback.hit(key, windowMs),
    );
  }
  status() {
    return { ok: this.ready, backend: "redis", shared: true, ...(this.ready ? {} : { error: this.lastError ?? "connecting" }) };
  }
  async close() {
    try {
      if (this.client.isOpen) await this.client.close();
    } catch {
      this.client.destroy?.();
    }
    await this.fallback.close();
  }
}

export function createCache(env = process.env, options = {}) {
  if (!env.REDIS_URL) return new MemoryCache(options);
  return new RedisCache({ url: env.REDIS_URL, prefix: env.REDIS_KEY_PREFIX || "wayline:", ...options });
}

// Rate limits keep their fixed-window behaviour; the counter lives in the cache so several app
// processes share it once REDIS_URL is set.
export function createRateLimiter(cache, DomainError) {
  return async function rateLimit(key, limit, window = 60000) {
    const { count } = await cache.hit("rate:" + key, window);
    if (count > limit) throw new DomainError("Too many requests. Please try again shortly.", 429, "RATE_LIMIT");
  };
}
