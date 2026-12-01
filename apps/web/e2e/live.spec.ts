import { expect, test } from "@playwright/test";

import { clearNotificationBacklog, db, expectLive, sharedWorkspace, signInAgain, signUp, waitUntilLive } from "./helpers/live";

// Live updates with two browsers (live updates TDD, test plan; needs
// LIVE_DRIVER=local on the server). Each test makes a change in one session
// and expects another to show it within 3 seconds, without a reload.
test.setTimeout(90_000);

// Single changes must appear within a few seconds; the 3 s p95 target is
// measured over 20 changes in PR 8's freshness test, not by one assertion on
// a shared CI runner.
const LIVE_WITHIN = 5_000;

test.afterEach(clearNotificationBacklog);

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
    await expect(sam.page.getByText("asked you to review")).toBeVisible({ timeout: LIVE_WITHIN });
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
    await expect(second.getByRole("button", { name: "Inbox, 0 unread" })).toBeVisible({ timeout: LIVE_WITHIN });
  });
});

function decision_key() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

test.describe("a live discussion", () => {
  async function longDiscussion(browser: import("@playwright/test").Browser) {
    const sam = await signUp(browser, "Sam");
    const maya = await signUp(browser, "Maya");
    const workspace = await sharedWorkspace(sam, maya);
    const prisma = await db();
    const discussion = await prisma.discussion.create({ data: { workspaceId: workspace.id, authorId: sam.id, title: "Which queue should notifications use?", body: "BullMQ or Vercel Queues?" } });
    for (let index = 1; index <= 24; index += 1) {
      await prisma.comment.create({ data: { workspaceId: workspace.id, discussionId: discussion.id, authorId: sam.id, body: `Earlier point ${index}: the queue needs retries and a dead-letter topic.`, createdAt: new Date(Date.now() - (30 - index) * 60_000) } });
    }
    const path = `/workspace/${workspace.id}/discussions/${discussion.id}`;
    return { sam, maya, path };
  }

  test("a new reply out of sight shows a pill, keeps Maya's place, draft and focus", async ({ browser }) => {
    const { sam, maya, path } = await longDiscussion(browser);
    // A slow device, where timing problems show (CI runners are slower too).
    await (await maya.context.newCDPSession(maya.page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await maya.page.goto(path);
    await waitUntilLive(maya.page);
    const thread = maya.page.getByRole("list", { name: "Replies" });
    await expect(thread.getByText("Earlier point 24")).toBeAttached();
    const reading = thread.getByText("Earlier point 6:");
    await reading.scrollIntoViewIfNeeded();
    const draft = maya.page.getByRole("region", { name: "Add your perspective" }).getByRole("textbox").first();
    await draft.fill("Half a thought about retries");
    const before = (await reading.boundingBox())!.y;

    await sam.page.goto(path);
    await sam.page.getByRole("region", { name: "Add your perspective" }).getByRole("textbox").first().fill("Vercel Queues, with a dead-letter topic.");
    await sam.page.getByRole("button", { name: "Post comment" }).click();

    await expectLive(maya.page, async () => {
      await expect(maya.page.getByRole("button", { name: "1 new reply from Sam" })).toBeVisible({ timeout: LIVE_WITHIN });
    });
    // The reply Maya was reading stays where it was on screen (FR-14).
    await expect.poll(async () => Math.abs((await reading.boundingBox())!.y - before), { timeout: 2_000 }).toBeLessThanOrEqual(2);
    await expect(draft).toHaveValue("Half a thought about retries");
    await expect(draft).toBeFocused();

    await maya.page.getByRole("button", { name: "1 new reply from Sam" }).click();
    await expect(thread.getByText("Vercel Queues, with a dead-letter topic.")).toBeInViewport();
    await expect(maya.page.getByRole("button", { name: /new repl/ })).toBeHidden();
  });

  test("deleting the discussion while Maya reads it keeps her draft", async ({ browser }) => {
    const { sam, maya, path } = await longDiscussion(browser);
    await maya.page.goto(path);
    await waitUntilLive(maya.page);
    await maya.page.getByRole("region", { name: "Add your perspective" }).getByRole("textbox").first().fill("My unsent reply about retries");

    await sam.page.goto(path);
    sam.page.on("dialog", (dialog) => void dialog.accept());
    await sam.page.getByRole("button", { name: "Discussion actions" }).click();
    await sam.page.getByRole("menuitem", { name: "Delete discussion" }).click();

    await expectLive(maya.page, async () => {
      await expect(maya.page.getByRole("alert").getByText("This discussion was deleted.")).toBeVisible({ timeout: LIVE_WITHIN });
    });
    await expect(maya.page.getByRole("textbox", { name: "Your unsent reply" })).toHaveValue("My unsent reply about retries");
    await expect(maya.page.getByRole("link", { name: "Back to Discussions" })).toBeVisible();
  });
});

test.describe("live lists and the overview", () => {
  async function team(browser: import("@playwright/test").Browser) {
    const maya = await signUp(browser, "Maya");
    const sam = await signUp(browser, "Sam");
    const workspace = await sharedWorkspace(maya, sam);
    return { maya, sam, workspace, base: `/workspace/${workspace.id}` };
  }

  test("a new discussion reaches the list; scrolled down, a pill appears and the place is kept", async ({ browser }) => {
    const { maya, sam, workspace, base } = await team(browser);
    const prisma = await db();
    for (let index = 1; index <= 18; index += 1) {
      await prisma.discussion.create({ data: { workspaceId: workspace.id, authorId: maya.id, title: `Older question ${index}`, body: "Context.", createdAt: new Date(Date.now() - (40 - index) * 60_000) } });
    }
    await sam.page.goto(`${base}/discussions`);
    await waitUntilLive(sam.page);
    const list = sam.page.getByRole("list", { name: "Discussions" });
    const reading = list.getByText("Older question 5", { exact: true });
    await reading.scrollIntoViewIfNeeded();
    const before = (await reading.boundingBox())!.y;

    await maya.page.goto(base);
    await maya.page.getByRole("link", { name: "Start a discussion" }).first().click();
    const composer = maya.page.getByRole("region", { name: "New discussion" });
    await composer.getByLabel("Title").fill("Should we add a status page?");
    await composer.getByLabel("Context").fill("Customers ask when things break.");
    await composer.getByRole("button", { name: "Publish discussion" }).click();

    await expectLive(sam.page, async () => {
      await expect(sam.page.getByRole("button", { name: "1 new discussion" })).toBeVisible({ timeout: LIVE_WITHIN });
    });
    await expect.poll(async () => Math.abs((await reading.boundingBox())!.y - before), { timeout: 2_000 }).toBeLessThanOrEqual(2);
    await sam.page.getByRole("button", { name: "1 new discussion" }).click();
    await expect(list.getByText("Should we add a status page?")).toBeInViewport();
  });

  test("finalizing a proposal moves it to Decided in a teammate's list", async ({ browser }) => {
    const { maya, sam, workspace, base } = await team(browser);
    const prisma = await db();
    const discussion = await prisma.discussion.create({ data: { workspaceId: workspace.id, authorId: maya.id, title: "Which queue?", body: "?" } });
    const decision = await prisma.decision.create({
      data: {
        workspaceId: workspace.id, sourceWorkspaceId: workspace.id, sourceDiscussionId: discussion.id, sourceDiscussionTitle: discussion.title,
        createdById: maya.id, createdByLabel: "Maya", question: "Adopt Playwright", outcome: "One journey per release.", rationale: "Catches what unit tests miss.",
        idempotencyKey: `live-${decision_key()}`,
      },
    });
    await sam.page.goto(`${base}/decisions`);
    await waitUntilLive(sam.page);
    const row = sam.page.getByRole("link", { name: /Adopt Playwright/ });
    await expect(row).toContainText("Proposal");

    await maya.page.goto(`${base}/decisions/${decision.id}`);
    await maya.page.getByRole("button", { name: "Finalize decision" }).click();
    await maya.page.getByRole("button", { name: "Confirm finalization" }).click();

    await expectLive(sam.page, async () => {
      await expect(row).toContainText("Decided", { timeout: LIVE_WITHIN });
    });
  });

  test("a reply shows in a teammate's overview activity", async ({ browser }) => {
    const { maya, sam, workspace, base } = await team(browser);
    const prisma = await db();
    const discussion = await prisma.discussion.create({ data: { workspaceId: workspace.id, authorId: maya.id, title: "Release checklist", body: "What must be true?" } });
    await sam.page.goto(base);
    await waitUntilLive(sam.page);

    await maya.page.goto(`${base}/discussions/${discussion.id}`);
    await maya.page.getByRole("region", { name: "Add your perspective" }).getByRole("textbox").first().fill("Green CI and a changelog entry.");
    await maya.page.getByRole("button", { name: "Post comment" }).click();

    await expectLive(sam.page, async () => {
      await expect(sam.page.getByText(/replied in/).first()).toBeVisible({ timeout: LIVE_WITHIN });
    });
  });
});

test.describe("a live decision page", () => {
  async function proposal(browser: import("@playwright/test").Browser, withReview: boolean) {
    const maya = await signUp(browser, "Maya");
    const sam = await signUp(browser, "Sam");
    const workspace = await sharedWorkspace(maya, sam);
    const prisma = await db();
    const discussion = await prisma.discussion.create({ data: { workspaceId: workspace.id, authorId: maya.id, title: "Which queue?", body: "?" } });
    const decision = await prisma.decision.create({
      data: {
        workspaceId: workspace.id, sourceWorkspaceId: workspace.id, sourceDiscussionId: discussion.id, sourceDiscussionTitle: discussion.title,
        createdById: maya.id, createdByLabel: "Maya", question: "Use Vercel Queues", outcome: "Vercel Queues.", rationale: "No extra service.",
        idempotencyKey: `live-${decision_key()}`,
      },
    });
    if (withReview) {
      await prisma.decisionReview.create({ data: { workspaceId: workspace.id, decisionId: decision.id, reviewerId: sam.id, reviewerLabel: "Sam", requestedByLabel: "Maya", state: "PENDING" } });
    }
    return { maya, sam, path: `/workspace/${workspace.id}/decisions/${decision.id}`, base: `/workspace/${workspace.id}` };
  }

  test("an approval from Home appears on the author's open decision", async ({ browser }) => {
    const { maya, sam, path } = await proposal(browser, true);
    await maya.page.goto(path);
    await waitUntilLive(maya.page);
    await expect(maya.page.getByText("0 of 1 approved").first()).toBeVisible();

    await sam.page.goto("/workspace");
    await sam.page.getByRole("button", { name: "Approve Use Vercel Queues" }).click();

    await expectLive(maya.page, async () => {
      await expect(maya.page.getByText("1 of 1 approved").first()).toBeVisible({ timeout: LIVE_WITHIN });
    });
  });

  test("deleting a proposal tells a teammate who has it open", async ({ browser }) => {
    const { maya, sam, path } = await proposal(browser, false);
    await sam.page.goto(path);
    await waitUntilLive(sam.page);
    await expect(sam.page.getByRole("heading", { level: 1, name: "Use Vercel Queues" })).toBeVisible();

    await maya.page.goto(path);
    await maya.page.getByRole("button", { name: "Delete proposal" }).click();
    await maya.page.getByRole("button", { name: "Delete", exact: true }).click();

    await expectLive(sam.page, async () => {
      await expect(sam.page.getByRole("alert").getByText("This decision was deleted.")).toBeVisible({ timeout: LIVE_WITHIN });
    });
    await expect(sam.page.getByRole("link", { name: "Back to Decisions" })).toBeVisible();
  });
});

test.describe("live membership", () => {
  async function removeMember(page: import("@playwright/test").Page, base: string, name: string) {
    await page.goto(`${base}/members`);
    await page.getByRole("button", { name: `Actions for ${name}` }).click();
    await page.getByRole("menuitem", { name: "Remove member" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Remove member" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  }

  test("a teammate's members page drops someone who was removed", async ({ browser }) => {
    const maya = await signUp(browser, "Maya");
    const sam = await signUp(browser, "Sam");
    const lee = await signUp(browser, "Lee");
    const workspace = await sharedWorkspace(maya, sam, lee);
    const base = `/workspace/${workspace.id}`;
    // Only owners and admins see the member directory.
    await (await db()).workspaceMember.update({ where: { workspaceId_userId: { workspaceId: workspace.id, userId: sam.id } }, data: { role: "ADMIN" } });
    await sam.page.goto(`${base}/members`);
    await waitUntilLive(sam.page);
    const members = sam.page.getByRole("list", { name: "Members" });
    await expect(members.getByText("Lee", { exact: true })).toBeVisible();

    await removeMember(maya.page, base, "Lee");

    await expectLive(sam.page, async () => {
      await expect(members.getByText("Lee", { exact: true })).toHaveCount(0, { timeout: LIVE_WITHIN });
    });
  });

  test("a member removed while in the workspace is told, and it leaves their sidebar", async ({ browser }) => {
    const maya = await signUp(browser, "Maya");
    const sam = await signUp(browser, "Sam");
    const workspace = await sharedWorkspace(maya, sam);
    const base = `/workspace/${workspace.id}`;
    await sam.page.goto(`${base}/discussions`);
    await waitUntilLive(sam.page);
    const sidebar = sam.page.getByRole("complementary", { name: "Application sidebar" });
    await expect(sidebar.getByText(workspace.name).first()).toBeVisible();

    await removeMember(maya.page, base, "Sam");

    await expectLive(sam.page, async () => {
      await expect(sam.page.getByRole("alert").filter({ hasText: `You no longer have access to ${workspace.name}.` })).toBeVisible({ timeout: LIVE_WITHIN });
    });
    await expect(sidebar.getByText(workspace.name)).toHaveCount(0);
    await expect(sam.page.getByRole("link", { name: "Go to Home" }).first()).toBeVisible();
  });
});

test.describe("your account across tabs and devices", () => {
  test("choosing dark mode in one tab switches the other", async ({ browser }) => {
    const sam = await signUp(browser, "Sam");
    const other = await sam.context.newPage();
    await other.goto("/workspace");
    await waitUntilLive(other);
    await expect(other.locator("html")).not.toHaveAttribute("data-theme", "dark");

    await sam.page.goto("/settings/appearance");
    await sam.page.getByRole("radio", { name: /^Dark/ }).check();

    await expectLive(other, async () => {
      await expect(other.locator("html")).toHaveAttribute("data-theme", "dark", { timeout: LIVE_WITHIN });
    });
  });

  test("signing a device out from another one sends it to sign-in with a notice", async ({ browser }) => {
    const laptop = await signUp(browser, "Sam");
    const phone = await signInAgain(browser, laptop);
    await laptop.page.goto("/workspace");
    await waitUntilLive(laptop.page);

    await phone.page.goto("/settings/security/sessions");
    await phone.page.getByRole("button", { name: "Sign out all other sessions" }).click();
    await phone.page.getByRole("group", { name: "Confirm signing out other sessions" }).or(phone.page.getByLabel("Confirm signing out other sessions")).getByRole("button", { name: "Sign out" }).click();

    await expect(laptop.page).toHaveURL(/\/login\?signedOut=1$/, { timeout: LIVE_WITHIN });
    await expect(laptop.page.getByRole("status").filter({ hasText: "You were signed out on this device." })).toBeVisible();
  });

  test("search results update in place without reshuffling", async ({ browser }) => {
    const maya = await signUp(browser, "Maya");
    const sam = await signUp(browser, "Sam");
    const workspace = await sharedWorkspace(maya, sam);
    const prisma = await db();
    const discussion = await prisma.discussion.create({ data: { workspaceId: workspace.id, authorId: maya.id, title: "Which queue?", body: "?" } });
    const proposal = (question: string) => prisma.decision.create({
      data: {
        workspaceId: workspace.id, sourceWorkspaceId: workspace.id, sourceDiscussionId: discussion.id, sourceDiscussionTitle: discussion.title,
        createdById: maya.id, createdByLabel: "Maya", question, outcome: "Zebrafish rollout plan.", rationale: "Zebrafish keeps it simple.",
        idempotencyKey: `live-${decision_key()}`,
      },
    });
    const first = await proposal("Zebrafish first option");
    await proposal("Zebrafish second option");
    await sam.page.goto("/search?q=zebrafish");
    await waitUntilLive(sam.page);
    const results = sam.page.getByRole("region", { name: "Search results" }).getByRole("listitem");
    await expect(results).toHaveCount(2);
    const before = await results.allInnerTexts();

    await maya.page.goto(`/workspace/${workspace.id}/decisions/${first.id}`);
    await maya.page.getByRole("button", { name: "Finalize decision" }).click();
    await maya.page.getByRole("button", { name: "Confirm finalization" }).click();

    await expectLive(sam.page, async () => {
      await expect(results.filter({ hasText: "Zebrafish first option" })).toContainText("Decided", { timeout: LIVE_WITHIN });
    });
    const after = await results.allInnerTexts();
    expect(after.map((text) => text.includes("first option"))).toEqual(before.map((text) => text.includes("first option")));
  });
});

// NFR-1, NFR-5 and NFR-6 together: a burst of 20 replies in about 10 s.
// Freshness is save-to-visible on the other session (p95 ≤ 3 s), the
// receiving page blocks its main thread for under 200 ms in total, and it
// ends equal to a fresh load.
test("a burst of 20 changes arrives fresh, keeps the page responsive and ends equal to a reload", async ({ browser }) => {
  test.setTimeout(150_000);
  const maya = await signUp(browser, "Maya");
  const sam = await signUp(browser, "Sam");
  const workspace = await sharedWorkspace(maya, sam);
  const prisma = await db();
  const discussion = await prisma.discussion.create({ data: { workspaceId: workspace.id, authorId: maya.id, title: "Burst", body: "Twenty replies." } });
  const path = `/workspace/${workspace.id}/discussions/${discussion.id}`;

  await sam.page.goto(path);
  await waitUntilLive(sam.page);
  await sam.page.evaluate(() => {
    const store = window as unknown as { __seen: Record<string, number>; __blocking: number };
    store.__seen = {};
    store.__blocking = 0;
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) store.__blocking += Math.max(0, entry.duration - 50); }).observe({ type: "longtask" });
    new MutationObserver(() => {
      for (const match of document.body.innerText.matchAll(/Burst reply (\d+)\./g)) store.__seen[match[1]!] ??= Date.now();
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });

  await maya.page.goto(path);
  const sent: Record<string, number> = {};
  for (let index = 1; index <= 20; index += 1) {
    sent[String(index)] = Date.now();
    const status = await maya.page.evaluate(async ({ discussionId, body }) => {
      const response = await fetch("/api/trpc/comment.create", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": sessionStorage.getItem("csrf_token") ?? "" },
        body: JSON.stringify({ json: { discussionId, body, idempotencyKey: crypto.randomUUID() } }),
      });
      return response.status;
    }, { discussionId: discussion.id, body: `Burst reply ${index}.` });
    expect(status).toBe(200);
    await maya.page.waitForTimeout(400);
  }

  await expect.poll(async () => Object.keys(await sam.page.evaluate(() => (window as unknown as { __seen: Record<string, number> }).__seen)).length, { timeout: 15_000 }).toBe(20);
  const seen = await sam.page.evaluate(() => (window as unknown as { __seen: Record<string, number> }).__seen);
  const latencies = Object.keys(sent).map((key) => seen[key]! - sent[key]!).sort((a, b) => a - b);
  const p95 = latencies[Math.ceil(latencies.length * 0.95) - 1]!;
  test.info().annotations.push({ type: "freshness", description: `p50 ${latencies[9]} ms, p95 ${p95} ms, max ${latencies[19]} ms` });
  expect(p95, `latencies: ${latencies.join(", ")}`).toBeLessThanOrEqual(3_000);

  const blocking = await sam.page.evaluate(() => (window as unknown as { __blocking: number }).__blocking);
  expect(blocking, "total blocking time while receiving the burst").toBeLessThan(200);

  // NFR-6: what live updates produced equals a fresh load.
  const replies = sam.page.getByRole("list", { name: "Replies" });
  await sam.page.waitForTimeout(1_000);
  const live = (await replies.allInnerTexts()).join("\n").replace(/\d+ (seconds?|minutes?) ago|just now/g, "");
  await sam.page.reload();
  await expect(replies).toContainText("Burst reply 1.");
  const fresh = (await replies.allInnerTexts()).join("\n").replace(/\d+ (seconds?|minutes?) ago|just now/g, "");
  expect(live).toBe(fresh);
});
