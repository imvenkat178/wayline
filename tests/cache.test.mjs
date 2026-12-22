// Shared cache and rate limits (ROADMAP G12.2). The Redis cases run against a real server when
// TEST_REDIS_URL is set, for example `docker run --rm -p 127.0.0.1:6380:6379 redis:7.4-alpine`
// with TEST_REDIS_URL=redis://127.0.0.1:6380; otherwise they are skipped.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { MemoryCache, RedisCache, createCache, createRateLimiter } from "../server/cache.mjs";
import { DomainError } from "../server/domain/journeys.mjs";

test("the memory cache expires values after their time to live", async () => {
  const cache = new MemoryCache();
  await cache.set("a", { x: 1 }, 1000, 0);
  assert.deepEqual(await cache.get("a", 999), { x: 1 });
  assert.equal(await cache.get("a", 1000), undefined);
});

test("the memory counter restarts after its window and stays bounded", async () => {
  const cache = new MemoryCache({ maxEntries: 3 });
  assert.deepEqual(await cache.hit("k", 1000, 0), { count: 1, resetAt: 1000 });
  assert.deepEqual(await cache.hit("k", 1000, 500), { count: 2, resetAt: 1000 });
  assert.deepEqual(await cache.hit("k", 1000, 1000), { count: 1, resetAt: 2000 });
  for (const key of ["b", "c", "d", "e"]) await cache.hit(key, 1000, 1000);
  assert.ok(cache.entries.size <= 3);
});

test("the rate limiter allows the limit and rejects the next request with 429", async () => {
  const limit = createRateLimiter(new MemoryCache(), DomainError);
  for (let i = 0; i < 3; i++) await limit("user:1", 3);
  await assert.rejects(limit("user:1", 3), (error) => error.status === 429 && error.code === "RATE_LIMIT");
  await limit("user:2", 3);
});

test("without REDIS_URL the cache is per process", () => {
  assert.deepEqual(createCache({}).status(), { ok: true, backend: "memory", shared: false });
});

test("an unreachable Redis reports not ok and falls back to memory", async (t) => {
  const cache = new RedisCache({ url: "redis://127.0.0.1:1", connectTimeoutMs: 200 });
  t.after(() => cache.close());
  const status = cache.status();
  assert.equal(status.ok, false);
  assert.equal(status.backend, "redis");
  assert.deepEqual(await cache.hit("k", 60000).then((r) => r.count), 1);
  assert.deepEqual(await cache.hit("k", 60000).then((r) => r.count), 2);
  await cache.set("v", { y: 2 }, 60000);
  assert.deepEqual(await cache.get("v"), { y: 2 });
});

const redisUrl = process.env.TEST_REDIS_URL;
test("two app processes share values and rate-limit counters through Redis", { skip: !redisUrl && "TEST_REDIS_URL is not set" }, async (t) => {
  const prefix = `wayline-test-${randomUUID()}:`;
  const first = new RedisCache({ url: redisUrl, prefix });
  const second = new RedisCache({ url: redisUrl, prefix });
  t.after(async () => {
    const keys = await first.client.keys(prefix + "*");
    if (keys.length) await first.client.del(keys);
    await first.close();
    await second.close();
  });
  await Promise.all([first.connected, second.connected]);
  assert.equal(first.status().ok, true);
  await first.set("geocode:south station", { lat: 42.35 }, 60000);
  assert.deepEqual(await second.get("geocode:south station"), { lat: 42.35 });
  const limitFirst = createRateLimiter(first, DomainError);
  const limitSecond = createRateLimiter(second, DomainError);
  await limitFirst("auth:203.0.113.9", 2);
  await limitSecond("auth:203.0.113.9", 2);
  await assert.rejects(limitFirst("auth:203.0.113.9", 2), (error) => error.status === 429);
  const ttl = await first.client.pTTL(prefix + "rate:auth:203.0.113.9");
  assert.ok(ttl > 0 && ttl <= 60000, `window TTL ${ttl}`);
  await first.set("short", { z: 1 }, 50);
  await new Promise((resolve) => setTimeout(resolve, 120));
  assert.equal(await second.get("short"), undefined);
});
