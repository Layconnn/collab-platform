import { afterEach, describe, expect, it, vi } from "vitest";

import { motionAllowed, scrollPageBy, setPageScroller, subscribeMotion } from "./motion";

function mockReducedMotion(reduce: boolean) {
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("reduce"),
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
  return listeners;
}

describe("motion preferences", () => {
  afterEach(() => {
    delete document.documentElement.dataset.motion;
    setPageScroller(null);
    vi.unstubAllGlobals();
  });

  it("allows motion unless the system or Commons asks for less", () => {
    mockReducedMotion(false);
    expect(motionAllowed()).toBe(true);
    document.documentElement.dataset.motion = "reduce";
    expect(motionAllowed()).toBe(false);
    delete document.documentElement.dataset.motion;
    mockReducedMotion(true);
    expect(motionAllowed()).toBe(false);
  });

  it("calls back when Reduce motion changes in Settings", async () => {
    mockReducedMotion(false);
    const changed = vi.fn();
    const unsubscribe = subscribeMotion(changed);
    document.documentElement.dataset.motion = "reduce";
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(changed).toHaveBeenCalled();
    unsubscribe();
  });

  it("moves the page through the smooth scroller while one runs", () => {
    const scrollBy = vi.fn();
    vi.stubGlobal("scrollBy", scrollBy);
    scrollPageBy(40);
    expect(scrollBy).toHaveBeenCalledWith(0, 40);

    const scroller = { actualScroll: 100, resize: vi.fn(), scrollTo: vi.fn() };
    setPageScroller(scroller);
    scrollPageBy(40);
    expect(scroller.resize).toHaveBeenCalled();
    expect(scroller.scrollTo).toHaveBeenCalledWith(140, { immediate: true });
  });
});
