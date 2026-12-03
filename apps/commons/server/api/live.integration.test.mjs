import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after, beforeEach } from "node:test";

import createJiti from "jiti";

// Live updates against a real database (live updates TDD, test plan FR-1,
// NFR-7): real mutations through the tRPC middleware publish the expected
// notices once, failed ones publish nothing, removing a member revokes their
// tokens, and live tokens cover only the member's own workspaces.
const databaseUrl = process.env.DECISION_TEST_DATABASE_URL;
if (!databaseUrl || !new URL(databaseUrl).pathname.endsWith("_decision_test")) {
  throw new Error("Set DECISION_TEST_DATABASE_URL to an isolated database ending in _decision_test.");
}
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = databaseUrl;
process.env.REDIS_URL ??= "redis://localhost:6379";
process.env.JWT_SECRET ??= "test-jwt-secret-123456789";
process.env.LIVE_DRIVER = "local";

const jiti = createJiti(import.meta.url, { nativeModules: ["@prisma/client"] });
const { appRouter } = jiti("./root.ts");
const { prisma } = jiti("../db/prisma.ts");
const { redis } = jiti("../cache/redis.ts");
const { setLiveDriverForTests } = jiti("../live/drivers.ts");
const { setRateLimitStore } = jiti("../middleware/rateLimit.ts");
// Limits are off here; rateLimit.integration.test.mjs covers the real ones.
const noLimits = { limit: async () => ({ success: true }) };
setRateLimitStore(noLimits);

const sent = [];
const revoked = [];
setLiveDriverForTests({
  name: "local",
  publish: async (batches) => { sent.push(...batches); },
  revokeUser: async (userId) => { revoked.push(userId); },
});

const suffix = () => randomUUID().replaceAll("-", "");
const createdUserIds = [];
const createdWorkspaceIds = [];
const caller = (user) => appRouter.createCaller({
  user: { id: user.id }, requestId: `live-test-${suffix()}`, headers: new Headers(),
  requestMethod: "POST", ip: null, responseHeaders: new Headers(),
});

async function user(name) {
  const unique = suffix();
  const created = await prisma.user.create({ data: { email: `${unique}@example.test`, username: `live_${unique.slice(0, 20)}`, name } });
  createdUserIds.push(created.id);
  return created;
}
async function workspace(owner, members = []) {
  const ws = await prisma.workspace.create({ data: { name: `Live ${suffix().slice(0, 6)}`, slug: `live-${suffix()}`, ownerId: owner.id } });
  createdWorkspaceIds.push(ws.id);
  await prisma.workspaceMember.createMany({ data: [{ workspaceId: ws.id, userId: owner.id, role: "OWNER" }, ...members.map((member) => ({ workspaceId: ws.id, userId: member.id, role: "MEMBER" }))] });
  return ws;
}
const discussion = (ws, author) => prisma.discussion.create({ data: { workspaceId: ws.id, authorId: author.id, title: "Which queue?", body: "Choose one." } });

// What was published, as "channel kind" pairs.
const published = () => sent.flatMap((batch) => batch.notices.map((notice) => `${batch.channel} ${notice.k}`)).sort();

beforeEach(() => { sent.length = 0; revoked.length = 0; });

after(async () => {
  setLiveDriverForTests(undefined);
  await prisma.workspace.deleteMany({ where: { id: { in: createdWorkspaceIds } } });
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  await prisma.$disconnect();
  redis.disconnect();
});

test("a reaction publishes one notice on the workspace channel, with the ids pages need", async () => {
  const maya = await user("Maya");
  const ws = await workspace(maya);
  const d = await discussion(ws, maya);
  await caller(maya).reaction.set({ workspaceId: ws.id, discussionId: d.id, emoji: "👍", active: true });
  assert.deepEqual(published(), [`ws:${ws.id} discussion.reacted`]);
  const notice = sent[0].notices[0];
  assert.equal(notice.d, d.id);
  assert.equal(notice.by, maya.id);
  assert.equal(JSON.stringify(notice).includes("Which queue"), false, "notices carry ids, never content");
});

test("saving and following reach the member's own channel", async () => {
  const maya = await user("Maya");
  const ws = await workspace(maya);
  const d = await discussion(ws, maya);
  await caller(maya).saved.set({ workspaceId: ws.id, discussionId: d.id, saved: true });
  await caller(maya).follow.set({ workspaceId: ws.id, discussionId: d.id, status: "MUTED" });
  assert.deepEqual(published(), [`user:${maya.id} discussion.followed`, `user:${maya.id} saved.changed`, `ws:${ws.id} discussion.followed`]);
});

test("invites and preferences publish; remembering the last workspace does not", async () => {
  const maya = await user("Maya");
  const ws = await workspace(maya);
  await caller(maya).invite.create({ workspaceId: ws.id });
  await caller(maya).preferences.update({ theme: "dark" });
  await caller(maya).preferences.visit({ workspaceId: ws.id });
  assert.deepEqual(published(), [`user:${maya.id} preferences.changed`, `ws:${ws.id} invite.changed`]);
});

test("removing a member tells the workspace and the member, and revokes the member's tokens", async () => {
  const maya = await user("Maya");
  const sam = await user("Sam");
  const ws = await workspace(maya, [sam]);
  await caller(maya).workspace.removeMember({ workspaceId: ws.id, userId: sam.id });
  assert.deepEqual(published(), [`user:${sam.id} membership.removed`, `ws:${ws.id} membership.removed`]);
  assert.deepEqual(revoked, [sam.id]);
});

test("a mutation that fails publishes nothing", async () => {
  const maya = await user("Maya");
  const outsider = await user("Outsider");
  const ws = await workspace(maya);
  const d = await discussion(ws, maya);
  await assert.rejects(caller(outsider).reaction.set({ workspaceId: ws.id, discussionId: d.id, emoji: "👍", active: true }));
  await assert.rejects(caller(outsider).workspace.removeMember({ workspaceId: ws.id, userId: maya.id }));
  assert.deepEqual(published(), []);
});

test("live tokens cover only the member's own channel and workspaces", async () => {
  const maya = await user("Maya");
  const sam = await user("Sam");
  const shared = await workspace(maya, [sam]);
  const mayasOnly = await workspace(maya);
  const token = await caller(sam).live.token();
  assert.equal(token.driver, "local");
  assert.deepEqual(token.channels.sort(), [`user:${sam.id}`, `ws:${shared.id}`].sort());
  assert.equal(token.channels.includes(`ws:${mayasOnly.id}`), false);
  await assert.rejects(appRouter.createCaller({ user: null, requestId: "anon", headers: new Headers(), requestMethod: "GET", ip: null, responseHeaders: new Headers() }).live.token(), /Authentication required/);
});
