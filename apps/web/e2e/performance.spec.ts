import { randomUUID } from "node:crypto";

import { expect, test, type Page } from "@playwright/test";

// Landing pages and liquid glass PRD, NFR-1: animation stays cheap. Only
// transform and opacity animate, glass surfaces are capped, nothing runs
// forever in the dashboard or with reduced motion, and scrolling Home does
// not block the main thread.

test.use({ extraHTTPHeaders: { "x-forwarded-for": `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } });

const CHEAP = new Set(["transform", "opacity", "offset", "easing", "composite", "computedOffset"]);

function animations(page: Page) {
  return page.evaluate(() => document.getAnimations().map((animation) => {
    const effect = animation.effect as KeyframeEffect | null;
    const frames = effect?.getKeyframes() ?? [];
    return {
      name: (animation as CSSAnimation).animationName ?? (animation as CSSTransition).transitionProperty ?? "script",
      properties: [...new Set(frames.flatMap((frame) => Object.keys(frame)))],
      infinite: effect?.getComputedTiming().iterations === Infinity,
    };
  }));
}

function glassOnScreen(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>("body *")].filter((element) => {
    const style = getComputedStyle(element);
    const filter = style.backdropFilter || (style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter;
    if (!filter || filter === "none") return false;
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight;
  }).length);
}

// The largest backdrop blur, in pixels, among surfaces on screen.
function strongestBlur(page: Page) {
  return page.evaluate(() => Math.max(0, ...[...document.querySelectorAll<HTMLElement>("body *")].map((element) => {
    const style = getComputedStyle(element);
    const filter = style.backdropFilter || (style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter || "";
    const match = /blur\(([\d.]+)px\)/.exec(filter);
    return match ? Number(match[1]) : 0;
  })));
}

// The landing pages keep a connection or two open, so "network idle" never
// comes; wait for the load event and a moment for animations to start.
async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.waitForTimeout(1000);
}

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(60);
  }
}

// Each landing page joins this list as it ships.
const LANDING = ["/", "/features", "/decisions", "/security", "/changelog", "/roadmap", "/about", "/terms", "/privacy"];

test("landing pages animate only transform and opacity, with a cap on glass", async ({ page }) => {
  test.setTimeout(180_000);
  for (const path of LANDING) {
    await page.goto(path);
    await settle(page);
    const running = await animations(page);
    const costly = running.filter((animation) => animation.properties.some((property) => !CHEAP.has(property)));
    expect(costly, `${path} ${JSON.stringify(costly)}`).toEqual([]);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 450) {
      await page.evaluate((top) => scrollTo(0, top), y);
      await page.waitForTimeout(80);
      expect(await glassOnScreen(page), `${path} at ${y}px`).toBeLessThanOrEqual(12);
    }
  }
});

test("with reduced motion, nothing on the landing pages animates forever", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  expect((await animations(page)).filter((animation) => animation.infinite)).toEqual([]);
});

test("scrolling Home blocks the main thread for under 200 ms in total", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  await page.evaluate(() => {
    const store = window as unknown as { __blocking: number };
    store.__blocking = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) store.__blocking += Math.max(0, entry.duration - 50);
    }).observe({ type: "longtask" });
  });
  await scrollThrough(page);
  await page.waitForTimeout(300);
  const blocking = await page.evaluate(() => (window as unknown as { __blocking: number }).__blocking);
  expect(blocking).toBeLessThan(200);
});

test("the dashboard runs no endless animation and uses little glass", async ({ page }) => {
  const id = randomUUID().replaceAll("-", "").slice(0, 10);
  await page.goto("/register");
  await page.getByLabel("Email").fill(`perf_${id}@example.test`);
  await page.getByLabel("Username").fill(`perf_${id}`);
  await page.getByLabel("Password", { exact: true }).fill(`perf-password-${id}`);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/workspace$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Loading skeletons pulse until their data arrives; then nothing should.
  await expect(page.locator(".animate-pulse")).toHaveCount(0, { timeout: 15_000 });
  await page.waitForTimeout(500);
  const endless = (await animations(page)).filter((animation) => animation.infinite);
  expect(endless, JSON.stringify(endless)).toEqual([]);
  expect(await glassOnScreen(page)).toBeLessThanOrEqual(4);
  // Quieter than the landing pages (22px): no dashboard surface blurs more
  // than 14px, including the command palette (landing pages PRD, FR-11).
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
  expect(await strongestBlur(page)).toBeLessThanOrEqual(14);
  expect(await glassOnScreen(page)).toBeLessThanOrEqual(4);
});
