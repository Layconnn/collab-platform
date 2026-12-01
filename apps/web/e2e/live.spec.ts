import { expect, test } from "@playwright/test";

import { db, expectLive, sharedWorkspace, signUp, waitUntilLive } from "./helpers/live";

// Live updates with two browsers (live updates TDD, test plan; needs
// LIVE_DRIVER=local on the server). Each test makes a change in one session
// and expects another to show it within 3 seconds, without a reload.
test.setTimeout(90_000);

test("a review request appears on the reviewer's Home without a reload", async ({ browser }) => {
  const maya = await signUp(browser, "Maya");
  const sam = await signUp(browser, "Sam");
  const workspace = await sharedWorkspace(maya, sam);
  const prisma = await db();
  const discussion = await prisma.discussion.create({ data: { workspaceId: workspace.id, authorId: maya.id, title: "Which queue?", body: "BullMQ or Vercel Queues?" } });
  const decision = await prisma.decision.create({
    data: {
      workspaceId: workspace.id, sourceWorkspaceId: workspace.id, sourceDiscussionId: discussion.id, sourceDiscussionTitle: discussion.title,
      createdById: maya.id, createdByLabel: "Maya", question: "Use Vercel Queues", outcome: "Vercel Queues.", rationale: "No extra service.",
      idempotencyKey: `live-${decision_key()}`,
    },
  });

  await sam.page.goto("/workspace");
  await waitUntilLive(sam.page);
  await expect(sam.page.getByText("asked you to review")).toHaveCount(0);

  await maya.page.goto(`/workspace/${workspace.id}/decisions/${decision.id}`);
  await maya.page.getByRole("button", { name: "Request review" }).click();
  const dialog = maya.page.getByRole("dialog", { name: "Request review" });
  await dialog.getByRole("checkbox", { name: /Sam/ }).check();
  const asked = Date.now();
  await dialog.getByRole("button", { name: "Ask 1 person" }).click();
  await expect(dialog).toBeHidden();

  await expectLive(sam.page, async () => {
    await expect(sam.page.getByText("asked you to review")).toBeVisible({ timeout: 3_000 });
  });
  test.info().annotations.push({ type: "freshness", description: `${Date.now() - asked} ms` });
});

test("marking everything read in one tab clears the unread count in the other", async ({ browser }) => {
  const maya = await signUp(browser, "Maya");
  const sam = await signUp(browser, "Sam");
  const workspace = await sharedWorkspace(maya, sam);
  const prisma = await db();
  await prisma.notification.create({
    data: { recipientUserId: sam.id, actorUserId: maya.id, workspaceId: workspace.id, type: "MENTION", message: "Maya mentioned you", dedupeKey: `live-${decision_key()}` },
  });

  const second = await sam.context.newPage();
  await sam.page.goto("/workspace");
  await second.goto("/workspace");
  await waitUntilLive(second);
  await expect(second.getByRole("button", { name: "Inbox, 1 unread" })).toBeVisible();

  await sam.page.getByRole("button", { name: "Inbox, 1 unread" }).click();
  await sam.page.getByRole("button", { name: "Mark all read" }).click();

  await expectLive(second, async () => {
    await expect(second.getByRole("button", { name: "Inbox, 0 unread" })).toBeVisible({ timeout: 3_000 });
  });
});

function decision_key() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
