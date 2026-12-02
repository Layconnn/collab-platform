import { randomUUID } from "node:crypto";

import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";

// Two-session helpers for live updates (live updates TDD, FR-21): each member
// gets their own browser context, so a change made in one appears in the
// other without a reload. Seeding goes straight to the e2e database.

export type Member = { context: BrowserContext; page: Page; id: string; username: string; name: string };

// Lazy: the database client is loaded only by tests that seed. The generated
// Prisma client is ESM, so it is loaded through jiti, as the seed scripts do.
let client: typeof import("../../server/db/prisma").prisma | undefined;
export async function db() {
  if (!client) {
    const { createJiti } = await import("jiti");
    const jiti = createJiti(__filename, { nativeModules: ["@prisma/client"] });
    client = (await jiti.import<typeof import("../../server/db/prisma")>("../../server/db/prisma.ts")).prisma;
  }
  return client;
}

const address = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

export async function signUp(browser: Browser, name: string): Promise<Member> {
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": address() } });
  const page = await context.newPage();
  const username = `${name.toLowerCase()}_${randomUUID().replaceAll("-", "").slice(0, 10)}`;
  await page.goto("/register");
  // On a busy machine the form can hydrate after typing starts and clear a
  // field; fill until all three hold their values.
  await expect(async () => {
    await page.getByLabel("Email").fill(`${username}@example.test`);
    await page.getByLabel("Username").fill(username);
    await page.getByLabel("Password", { exact: true }).fill(`password-${username}`);
    await expect(page.getByLabel("Email")).toHaveValue(`${username}@example.test`, { timeout: 500 });
    await expect(page.getByLabel("Username")).toHaveValue(username, { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/workspace$/, { timeout: 20_000 });
  const prisma = await db();
  const user = await prisma.user.update({ where: { username }, data: { name }, select: { id: true } });
  return { context, page, id: user.id, username, name };
}

// A workspace owned by the first member, with the others as members.
export async function sharedWorkspace(owner: Member, ...members: Member[]) {
  const prisma = await db();
  const unique = randomUUID().replaceAll("-", "").slice(0, 10);
  const workspace = await prisma.workspace.create({ data: { name: `Live ${unique.slice(0, 4)}`, slug: `live-${unique}`, ownerId: owner.id } });
  await prisma.workspaceMember.createMany({ data: [{ workspaceId: workspace.id, userId: owner.id, role: "OWNER" }, ...members.map((member) => ({ workspaceId: workspace.id, userId: member.id, role: "MEMBER" as const }))] });
  return workspace;
}

// Waits until the page is listening for live notices.
export async function waitUntilLive(page: Page) {
  await page.waitForResponse((response) => response.url().includes("/api/live/stream") && response.status() === 200, { timeout: 15_000 }).catch(() => undefined);
  await page.waitForTimeout(300);
}

// Asserts something appears without the page reloading.
export async function expectLive(page: Page, check: () => Promise<void>) {
  const navigations: string[] = [];
  const onNavigate = (frame: { url(): string; parentFrame(): unknown }) => { if (!frame.parentFrame()) navigations.push(frame.url()); };
  page.on("framenavigated", onNavigate);
  try {
    await check();
  } finally {
    page.off("framenavigated", onNavigate);
  }
  expect(navigations, "the page must update without reloading").toEqual([]);
}

// The same member on a second device: a new browser context, signed in.
export async function signInAgain(browser: Browser, member: Member): Promise<Member> {
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": address() } });
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByLabel("Email").fill(`${member.username}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill(`password-${member.username}`);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/workspace$/, { timeout: 20_000 });
  return { ...member, context, page };
}

// Live tests queue notification jobs that no worker delivers here; clear them
// so the smoke test's backlog health check sees only its own (tests run one at
// a time, playwright.config.ts).
export async function clearNotificationBacklog() {
  const { default: Redis } = await import("ioredis");
  const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", { lazyConnect: true, maxRetriesPerRequest: 1 });
  try {
    await redis.connect();
    await redis.del("notifications:pending");
  } catch {
    // Without Redis there is no backlog to clear.
  } finally {
    redis.disconnect();
  }
}
