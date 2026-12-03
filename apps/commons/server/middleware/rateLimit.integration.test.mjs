import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import createJiti from "jiti";

// The real limiter (issue 304) against Upstash's REST API: locally and in CI,
// the serverless-redis-http container in front of Redis.
if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
  throw new Error("Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (see docs/DEVELOPMENT.md).");
}
process.env.NODE_ENV = "test";
process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/my_platform_test";
process.env.REDIS_URL ??= "redis://localhost:6379";
process.env.JWT_SECRET ??= "test-jwt-secret-123456789";

const jiti = createJiti(import.meta.url);
const { createRateLimitGuard, createRateLimitGuardByKey } = jiti("./rateLimit.ts");

const tooMany = (error) => error?.code === "TOO_MANY_REQUESTS";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// A route of its own per test, so runs never share counters.
const route = (name) => `test.${name}.${randomUUID().slice(0, 8)}`;
const quietly = async (run) => {
  const original = console.warn;
  console.warn = () => {};
  try {
    return await run();
  } finally {
    console.warn = original;
  }
};
const outcome = (promise) => promise.then(() => "ok", (error) => (tooMany(error) ? "limited" : Promise.reject(error)));

test("a caller is blocked after the limit, and other callers and routes are not", async () => {
  const guard = createRateLimitGuard({ routeKey: route("block"), limit: 3, windowSeconds: 60 });
  const other = createRateLimitGuard({ routeKey: route("other"), limit: 3, windowSeconds: 60 });

  for (let i = 0; i < 3; i += 1) await guard("maya", `req-${i}`);
  await quietly(() => assert.rejects(guard("maya", "req-4"), tooMany));
  // Blocked callers are answered from memory too.
  await quietly(() => assert.rejects(guard("maya", "req-5"), tooMany));

  await assert.doesNotReject(guard("sam", "req-6"));
  await assert.doesNotReject(other("maya", "req-7"));
});

test("address limits keep a bucket per address", async () => {
  const login = createRateLimitGuardByKey({ routeKey: route("login"), limit: 1, windowSeconds: 60 });
  await login("10.9.0.1", "req-1");
  await quietly(() => assert.rejects(login("10.9.0.1", "req-2"), tooMany));
  await assert.doesNotReject(login("10.9.0.2", "req-3"));
});

test("a caller gets through again once the window has passed", async () => {
  const guard = createRateLimitGuard({ routeKey: route("reset"), limit: 1, windowSeconds: 1 });
  await guard("maya", "req-1");
  await quietly(() => assert.rejects(guard("maya", "req-2"), tooMany));
  // A sliding window counts the previous window too: two windows clear it.
  await wait(2100);
  await assert.doesNotReject(guard("maya", "req-3"));
});

test("a burst across the window boundary cannot double the limit", async () => {
  const windowMs = 4000;
  const guard = createRateLimitGuard({ routeKey: route("burst"), limit: 5, windowSeconds: windowMs / 1000 });

  // Use the whole limit in the last eighth of a window...
  const intoWindow = Date.now() % windowMs;
  await wait((windowMs - intoWindow + windowMs * 0.85) % windowMs);
  for (let i = 0; i < 5; i += 1) await guard("maya", `late-${i}`);

  // ...then try again just after the next one starts. A fixed window would
  // let all five through; the sliding window still counts most of the last one.
  await wait(windowMs - (Date.now() % windowMs) + 50);
  const results = await quietly(async () => {
    const all = [];
    for (let i = 0; i < 5; i += 1) all.push(await outcome(guard("maya", `early-${i}`)));
    return all;
  });
  assert.ok(results.filter((result) => result === "ok").length <= 1, `got ${results.join(", ")}`);
});
