import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";

import createJiti from "jiti";

// Workspace settings (workspace settings PRD) against a real database and
// Redis: renaming and changing the address, seen by every member at once.
const databaseUrl = process.env.DECISION_TEST_DATABASE_URL;
if (!databaseUrl || !new URL(databaseUrl).pathname.endsWith("_decision_test")) {
  throw new Error("Set DECISION_TEST_DATABASE_URL to an isolated database ending in _decision_test.");
}
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = databaseUrl;
process.env.REDIS_URL ??= "redis://localhost:6379";
process.env.JWT_SECRET ??= "test-jwt-secret-123456789";

const jiti = createJiti(import.meta.url, { nativeModules: ["@prisma/client"] });
const { workspaceRouter } = jiti("./routers/workspace.router.ts");
const { attachmentRouter } = jiti("./routers/attachment.router.ts");
const { prisma } = jiti("../db/prisma.ts");
const { redis } = jiti("../cache/redis.ts");
const { setRateLimitStore } = jiti("../middleware/rateLimit.ts");
// Limits are off here; rateLimit.integration.test.mjs covers the real ones.
const noLimits = { limit: async () => ({ success: true }) };
setRateLimitStore(noLimits);

const suffix = () => randomUUID().replaceAll("-", "").slice(0, 12);
const createdUserIds = [];
const context = (userId) => ({
  user: { id: userId }, requestId: `ws-settings-${suffix()}`, headers: new Headers(),
  requestMethod: "POST", ip: null, responseHeaders: new Headers(),
});
const workspaces = (userId) => workspaceRouter.createCaller(context(userId));

async function user(name) {
  const unique = suffix();
  const created = await prisma.user.create({ data: { email: `${unique}@example.test`, username: `wss_${unique}`, name } });
  createdUserIds.push(created.id);
  return created;
}

async function team() {
  const [maya, lee, sam] = await Promise.all(["Maya", "Lee", "Sam"].map(user));
  const ws = await workspaces(maya.id).create({ name: "Platfrom", slug: `platfrom-${suffix()}` });
  await prisma.workspaceMember.createMany({ data: [
    { workspaceId: ws.id, userId: lee.id, role: "ADMIN" },
    { workspaceId: ws.id, userId: sam.id, role: "MEMBER" },
  ] });
  return { ws, maya, lee, sam };
}
const listedNames = async (userId) => (await workspaces(userId).listForUser({ take: 20 })).items.map((item) => item.name);

after(async () => {
  await prisma.workspace.deleteMany({ where: { ownerId: { in: createdUserIds } } });
  for (const id of createdUserIds.reverse()) await prisma.user.deleteMany({ where: { id } });
  await prisma.$disconnect();
  redis.disconnect();
});

test("an admin renames the workspace; every member sees the new name at once", async () => {
  const { ws, lee, sam } = await team();
  assert.deepEqual(await listedNames(sam.id), ["Platfrom"]); // cached now
  const renamed = await workspaces(lee.id).update({ workspaceId: ws.id, name: "Platform" });
  assert.equal(renamed.name, "Platform");
  assert.deepEqual(await listedNames(sam.id), ["Platform"]);
  assert.equal((await workspaces(sam.id).getById({ workspaceId: ws.id })).name, "Platform");

  const event = await prisma.activityEvent.findFirstOrThrow({ where: { workspaceId: ws.id, kind: "WORKSPACE_UPDATED" }, orderBy: { createdAt: "desc" } });
  assert.equal(event.summary.previousName, "Platfrom");
  assert.equal(event.summary.name, "Platform");
});

test("the address can change unless another workspace uses it; members can't change either", async () => {
  const { ws, maya, sam } = await team();
  const other = await team();
  const slug = `platform-${suffix()}`;
  await workspaces(maya.id).update({ workspaceId: ws.id, slug });
  assert.equal((await prisma.workspace.findUniqueOrThrow({ where: { id: ws.id } })).slug, slug);
  const event = await prisma.activityEvent.findFirstOrThrow({ where: { workspaceId: ws.id, kind: "WORKSPACE_UPDATED" }, orderBy: { createdAt: "desc" } });
  assert.equal(event.summary.previousName, event.summary.name);
  assert.notEqual(event.summary.previousSlug, event.summary.slug);

  await assert.rejects(workspaces(other.maya.id).update({ workspaceId: other.ws.id, slug }), (error) => error.code === "CONFLICT");
  await assert.rejects(workspaces(sam.id).update({ workspaceId: ws.id, name: "Mine now" }), (error) => error.code === "FORBIDDEN" || error.code === "NOT_FOUND");
  assert.equal((await prisma.workspace.findUniqueOrThrow({ where: { id: ws.id } })).name, "Platfrom");
});

test("storage use: what counts against the 1 GB, by kind, and the largest files with where they live", async () => {
  const { ws, maya, sam } = await team();
  const outsider = await user("Outsider");
  const discussion = await prisma.discussion.create({ data: { workspaceId: ws.id, authorId: maya.id, title: "Launch plan", body: "Files attached." } });
  const reply = await prisma.comment.create({ data: { workspaceId: ws.id, discussionId: discussion.id, authorId: sam.id, body: "Mockups." } });
  const decision = await prisma.decision.create({ data: { workspaceId: ws.id, createdById: maya.id, createdByLabel: "Maya", question: "Ship in March?", sourceDiscussionTitle: "Launch plan", idempotencyKey: `k-${suffix()}` } });
  const MB = 1024 * 1024;
  const file = (data) => prisma.attachment.create({ data: { workspaceId: ws.id, key: `files/${ws.id}/${suffix()}`, status: "ATTACHED", attachedAt: new Date(), ...data } });
  await file({ fileName: "deck.pdf", contentType: "application/pdf", size: 9 * MB, uploaderId: maya.id, discussionId: discussion.id });
  await file({ fileName: "mock.png", contentType: "image/png", size: 4 * MB, uploaderId: sam.id, commentId: reply.id });
  await file({ fileName: "budget.xlsx", contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", size: 2 * MB, uploaderId: maya.id, decisionId: decision.id });
  await file({ fileName: "notes.zip", contentType: "application/zip", size: 1 * MB, uploaderId: maya.id, discussionId: discussion.id });
  // Still uploading: counts against the limit, as the upload check does, but isn't listed.
  await prisma.attachment.create({ data: { workspaceId: ws.id, key: `files/${ws.id}/${suffix()}`, fileName: "half.png", contentType: "image/png", size: 3 * MB, uploaderId: sam.id } });

  const usage = await attachmentRouter.createCaller(context(sam.id)).storageUsage({ workspaceId: ws.id });
  assert.equal(usage.usedBytes, 19 * MB);
  assert.equal(usage.limitBytes, 1024 * MB);
  assert.deepEqual(usage.kinds.map((k) => [k.kind, k.bytes / MB, k.count]), [["images", 7, 2], ["pdfs", 9, 1], ["documents", 2, 1], ["other", 1, 1]]);
  assert.deepEqual(usage.largest.map((f) => f.fileName), ["deck.pdf", "mock.png", "budget.xlsx", "notes.zip"]);
  assert.deepEqual(usage.largest[0].place, { kind: "discussion", title: "Launch plan", href: `/workspace/${ws.id}/discussions/${discussion.id}` });
  assert.deepEqual(usage.largest[1].place, { kind: "reply", title: "Launch plan", href: `/workspace/${ws.id}/discussions/${discussion.id}#comment-${reply.id}` });
  assert.deepEqual(usage.largest[2].place, { kind: "decision", title: "Ship in March?", href: `/workspace/${ws.id}/decisions/${decision.id}` });
  assert.equal(usage.largest[1].uploader, "Sam");

  await assert.rejects(attachmentRouter.createCaller(context(outsider.id)).storageUsage({ workspaceId: ws.id }), (error) => error.code === "NOT_FOUND");
});

test("only the owner deletes, after typing the name; it vanishes for every member and its files are queued", async () => {
  const { ws, maya, lee, sam } = await team();
  const discussion = await prisma.discussion.create({ data: { workspaceId: ws.id, authorId: sam.id, title: "Old test", body: "To be deleted." } });
  const key = `files/${ws.id}/${suffix()}`;
  await prisma.attachment.create({ data: { workspaceId: ws.id, key, fileName: "a.pdf", contentType: "application/pdf", size: 10, status: "ATTACHED", attachedAt: new Date(), discussionId: discussion.id, uploaderId: sam.id } });
  await prisma.userPreference.create({ data: { userId: sam.id, defaultWorkspaceId: ws.id, lastWorkspaceId: ws.id } });
  assert.deepEqual(await listedNames(sam.id), ["Platfrom"]); // cached now

  await assert.rejects(workspaces(lee.id).remove({ workspaceId: ws.id, confirmName: "Platfrom" }), (error) => error.code === "FORBIDDEN" || error.code === "NOT_FOUND");
  await assert.rejects(workspaces(maya.id).remove({ workspaceId: ws.id, confirmName: "platfrom" }), (error) => error.code === "BAD_REQUEST");
  assert.ok(await prisma.workspace.findUnique({ where: { id: ws.id } }));

  assert.deepEqual(await workspaces(maya.id).remove({ workspaceId: ws.id, confirmName: "Platfrom" }), { success: true });
  assert.equal(await prisma.workspace.findUnique({ where: { id: ws.id } }), null);
  assert.equal(await prisma.discussion.findUnique({ where: { id: discussion.id } }), null);
  assert.deepEqual(await listedNames(sam.id), []);
  assert.deepEqual(await listedNames(lee.id), []);
  await assert.rejects(workspaces(sam.id).getById({ workspaceId: ws.id }), (error) => error.code === "NOT_FOUND" || error.code === "FORBIDDEN");
  const prefs = await prisma.userPreference.findUniqueOrThrow({ where: { userId: sam.id } });
  assert.equal(prefs.defaultWorkspaceId, null);
  assert.equal(prefs.lastWorkspaceId, null);
  assert.equal(await prisma.deletedFile.count({ where: { key } }), 1);
  await prisma.deletedFile.deleteMany({ where: { key } });
});
