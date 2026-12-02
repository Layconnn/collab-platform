import assert from "node:assert/strict";
import test, { after } from "node:test";

import createJiti from "jiti";

// Every procedure the browser's live rules refresh must exist on the server
// router (live updates TDD, FR-21): a rename breaks this test, not the app.
process.env.NODE_ENV = "test";
process.env.DATABASE_URL ??= "postgresql://unused:unused@localhost:5432/unused";
process.env.REDIS_URL ??= "redis://localhost:6379";
process.env.JWT_SECRET ??= "test-jwt-secret-123456789";

const jiti = createJiti(import.meta.url, { nativeModules: ["@prisma/client"] });
const { appRouter } = jiti("../api/root.ts");
const { LIVE_RULES, EVERYTHING } = jiti("../../lib/live/rules.ts");
const { LIVE_KINDS } = jiti("../../../../packages/validators/src/live.ts");
const { redis } = jiti("../cache/redis.ts");

after(() => redis.disconnect());

test("every live kind has a rule", () => {
  assert.deepEqual(LIVE_KINDS.filter((kind) => !(kind in LIVE_RULES)), []);
});

test("every rule names real query procedures", () => {
  const procedures = appRouter._def.procedures;
  const missing = [];
  for (const [kind, rule] of Object.entries(LIVE_RULES)) {
    if (rule === EVERYTHING) continue;
    for (const target of rule) {
      const procedure = procedures[target.path];
      if (!procedure || procedure._def.type !== "query") missing.push(`${kind} -> ${target.path}`);
    }
  }
  assert.deepEqual(missing, []);
});
