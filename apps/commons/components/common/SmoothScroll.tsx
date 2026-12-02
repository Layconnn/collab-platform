"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { motionAllowed, setPageScroller, subscribeMotion } from "@/lib/motion";

// Keys the browser scrolls the page with. Pressing one cancels any ease in
// progress, or the ease would pull the page back from where the key took it.
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

function typingIn(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

// Eases mouse-wheel and trackpad scrolling of the page (landing motion FRD,
// FR-9). Touch, the keyboard, the scrollbar and find-in-page stay native,
// panels that scroll on their own scroll natively, and nothing runs when
// motion is reduced.
export function SmoothScroll() {
  useEffect(() => {
    let lenis: Lenis | null = null;
    let frame = 0;

    const onKeyDown = (event: KeyboardEvent) => {
      if (lenis && SCROLL_KEYS.has(event.key) && !typingIn(event.target)) lenis.scrollTo(lenis.actualScroll, { immediate: true });
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      lenis?.destroy();
      lenis = null;
      setPageScroller(null);
    };

    const start = () => {
      if (lenis || !motionAllowed()) return;
      lenis = new Lenis({
        lerp: 0.12,
        smoothWheel: true,
        syncTouch: false,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
        anchors: { offset: -88 },
        // A menu or dialog that locks the page sets overflow: hidden; the
        // page must not move under it.
        virtualScroll: () => getComputedStyle(document.body).overflowY !== "hidden",
      });
      setPageScroller(lenis);
      const tick = (time: number) => {
        lenis?.raf(time);
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    start();
    window.addEventListener("keydown", onKeyDown, { capture: true });
    const unsubscribe = subscribeMotion(() => (motionAllowed() ? start() : stop()));
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      unsubscribe();
      stop();
    };
  }, []);

  return null;
}
