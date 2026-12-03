import assert from "node:assert/strict";
import test from "node:test";

import createJiti from "jiti";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/my_platform_test";
process.env.REDIS_URL ??= "redis://localhost:6379";
process.env.JWT_SECRET ??= "test-jwt-secret-123456789";
process.env.JWT_REFRESH_SECRET ??= "test-jwt-refresh-secret-123456789";
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

const jiti = createJiti(import.meta.url);
const { createRateLimitGuard, createRateLimitGuardByKey, setRateLimitStore, UNKNOWN_CLIENT } = jiti("./rateLimit.ts");

// A store that counts per route and identifier, with no window: the window
// itself is Upstash's job and rateLimit.integration.test.mjs covers it.
function countingStore() {
  const counts = new Map();
  return {
    counts,
    async limit(options, identifier) {
      const key = `ratelimit:${options.routeKey}:${identifier}`;
      const next = (counts.get(key) ?? 0) + 1;
      counts.set(key, next);
      return { success: next <= options.limit };
    },
  };
}

const tooMany = (error) => typeof error === "object" && error !== null && "code" in error && error.code === "TOO_MANY_REQUESTS";

async function capturingWarnings(run) {
  const warnings = [];
  const original = console.warn;
  console.warn = (line) => warnings.push(String(line));
  try {
    await run();
  } finally {
    console.warn = original;
  }
  return warnings;
}

test("rate limit is enforced per user and per route", async () => {
  const store = countingStore();
  const getById = createRateLimitGuard({ routeKey: "workspace.getById", limit: 2, windowSeconds: 60 }, store);
  const addMember = createRateLimitGuard({ routeKey: "workspace.addMember", limit: 2, windowSeconds: 60 }, store);

  await getById("user-1", "req-1");
  await getById("user-1", "req-1");
  await assert.rejects(getById("user-1", "req-1"), tooMany);

  // A different route does not share the bucket.
  await addMember("user-1", "req-1");
  await addMember("user-1", "req-1");
  await assert.rejects(addMember("user-1", "req-1"), tooMany);

  // A different user has a bucket of their own.
  await assert.doesNotReject(getById("user-2", "req-2"));

  assert.deepEqual([...store.counts.keys()].sort(), [
    "ratelimit:workspace.addMember:user:user-1",
    "ratelimit:workspace.getById:user:user-1",
    "ratelimit:workspace.getById:user:user-2",
  ]);
});

test("a block is recorded as a security event naming the route and limit", async () => {
  const guard = createRateLimitGuard({ routeKey: "comment.create", limit: 1, windowSeconds: 60 }, countingStore());
  await guard("user-1", "req-1");
  const warnings = await capturingWarnings(() => assert.rejects(guard("user-1", "req-2"), tooMany));
  const hit = warnings.map((line) => JSON.parse(line)).find((event) => event.event === "security.rate_limit.hit");
  assert.equal(hit.routeKey, "comment.create");
  assert.equal(hit.userId, "user-1");
  assert.equal(hit.limit, 1);
});

test("address limits keep one bucket per address, and a missing address is recorded every time", async () => {
  const store = countingStore();
  const login = createRateLimitGuardByKey({ routeKey: "auth.login", limit: 1, windowSeconds: 60 }, store);

  await login("10.0.0.1", "req-1");
  await assert.rejects(login("10.0.0.1", "req-1"), tooMany);
  await assert.doesNotReject(login("10.0.0.2", "req-2"));
  assert.ok(store.counts.has("ratelimit:auth.login:key:10.0.0.1"));

  const warnings = await capturingWarnings(async () => {
    await login(UNKNOWN_CLIENT, "req-3");
    await assert.rejects(login(UNKNOWN_CLIENT, "req-4"), tooMany);
  });
  const missing = warnings.map((line) => JSON.parse(line)).filter((event) => event.event === "security.rate_limit.missing_client_address");
  assert.deepEqual(missing.map((event) => event.requestId), ["req-3", "req-4"]);
  assert.equal(missing[0].routeKey, "auth.login");
});

test("guards without a store of their own use the one set for all of them", async () => {
  const guard = createRateLimitGuard({ routeKey: "search.query", limit: 1, windowSeconds: 60 });
  setRateLimitStore({ limit: async () => ({ success: false }) });
  try {
    await capturingWarnings(() => assert.rejects(guard("user-1", "req-1"), tooMany));
  } finally {
    setRateLimitStore(null);
  }
});

test("without Upstash settings a guard refuses instead of letting requests through", async () => {
  const guard = createRateLimitGuard({ routeKey: "search.query", limit: 1, windowSeconds: 60 });
  await assert.rejects(guard("user-1", "req-1"), /UPSTASH_REDIS_REST_URL/);
});
