import { afterEach, describe, expect, it, vi } from "vitest";

import { motionAllowed, navbarNext, scrollPageBy, setPageScroller, subscribeMotion } from "./motion";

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

describe("navbarNext", () => {
  const at = (y: number, previousY: number, extra: Partial<{ menuOpen: boolean; focusInside: boolean }> = {}) => ({ y, previousY, menuOpen: false, focusInside: false, ...extra });

  it("is always shown near the top", () => {
    expect(navbarNext("hidden", at(80, 60))).toBe("shown");
  });

  it("hides after scrolling down more than 8 px and shows after scrolling up more than 4 px", () => {
    expect(navbarNext("shown", at(409, 400))).toBe("hidden");
    expect(navbarNext("hidden", at(395, 400))).toBe("shown");
  });

  it("keeps its state on small moves", () => {
    expect(navbarNext("shown", at(408, 400))).toBe("shown");
    expect(navbarNext("hidden", at(396, 400))).toBe("hidden");
  });

  it("stays while its menu is open or focus is inside it", () => {
    expect(navbarNext("shown", at(900, 400, { menuOpen: true }))).toBe("shown");
    expect(navbarNext("hidden", at(900, 400, { focusInside: true }))).toBe("shown");
  });
});
