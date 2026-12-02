"use client";

import { useEffect, useLayoutEffect } from "react";

import { motionAllowed, subscribeMotion } from "@/lib/motion";

// Landing page motion (landing motion FRD). Sections enter as they scroll
// into view (FR-1 to FR-3, FR-14, FR-15); screenshots tilt and cards glow
// under a fine pointer (FR-5); the hero's ambient light pauses when it is out
// of view or the tab is hidden (FR-8). Runs before paint on every landing page: it tags the page's
// sections (data-reveal) and its card grids and tick lists
// (data-reveal-stagger), marks everything already on screen as in, and only
// then turns motion on (html.mk-motion), so the first screen never hides.
// Without JavaScript or with reduced motion nothing is tagged hidden.

// useLayoutEffect warns during server rendering; this only runs in the browser.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const STAGGER_LIMIT = 6;
const MAX_TILT = 4;
// When a grid's entrance has finished, its items answer the pointer at once.
const ENTRANCE_MS = 900;

function tag(main: HTMLElement) {
  for (const section of main.querySelectorAll<HTMLElement>("section")) section.dataset.reveal = "";
  // Long-form pages (Terms, Privacy) have no sections: their text enters as one block.
  if (!main.querySelector("section")) for (const block of main.children) (block as HTMLElement).dataset.reveal = "";
  // Card grids and tick lists: two or more glass cards, or list items.
  for (const list of main.querySelectorAll<HTMLElement>("ul, ol, div")) {
    const items = [...list.children] as HTMLElement[];
    const cards = items.length >= 2 && items.every((item) => item.classList.contains("glass") || item.tagName === "LI");
    if (!cards || list.closest("[data-reveal-stagger]")) continue;
    list.dataset.revealStagger = "";
    items.forEach((item, index) => item.style.setProperty("--i", String(Math.min(index, STAGGER_LIMIT - 1))));
  }
}

function inView(element: Element) {
  const box = element.getBoundingClientRect();
  return box.top < innerHeight && box.bottom > 0;
}

export function MotionRoot({ pathname }: { pathname: string }) {
  useBrowserLayoutEffect(() => {
    const root = document.documentElement;
    const main = document.getElementById("main-content");
    if (!main) return;
    let observer: IntersectionObserver | null = null;
    const targets = () => main.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-stagger]");
    const timers = new Set<number>();
    const show = (element: Element) => {
      element.classList.add("is-in");
      observer?.unobserve(element);
      const timer = window.setTimeout(() => element.classList.add("is-done"), ENTRANCE_MS);
      timers.add(timer);
    };

    const start = () => {
      if (observer || !motionAllowed() || typeof IntersectionObserver === "undefined") return;
      tag(main);
      for (const element of targets()) if (inView(element)) element.classList.add("is-in", "is-done");
      root.classList.add("mk-motion");
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) if (entry.isIntersecting) show(entry.target);
      }, { threshold: 0.15 });
      for (const element of targets()) if (!element.classList.contains("is-in")) observer.observe(element);
    };
    const stop = () => {
      observer?.disconnect();
      observer = null;
      root.classList.remove("mk-motion");
    };

    // Pointer response: one listener, variables written once per frame.
    const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false;
    let pointerFrame = 0;
    let current: HTMLElement | null = null;
    const clear = (element: HTMLElement | null) => {
      for (const name of ["--tilt-x", "--tilt-y", "--mx", "--my"]) element?.style.removeProperty(name);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!motionAllowed()) return;
      const target = (event.target as Element | null)?.closest<HTMLElement>("[data-tilt], [data-glow]") ?? null;
      if (target !== current) { clear(current); current = target; }
      if (!target || pointerFrame) return;
      const { clientX, clientY } = event;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        const box = target.getBoundingClientRect();
        const x = clientX - box.left;
        const y = clientY - box.top;
        if (target.hasAttribute("data-tilt")) {
          const clamp = (value: number) => Math.max(-MAX_TILT, Math.min(MAX_TILT, value));
          target.style.setProperty("--tilt-x", `${clamp((x / box.width - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
          target.style.setProperty("--tilt-y", `${clamp((0.5 - y / box.height) * 2 * MAX_TILT).toFixed(2)}deg`);
        } else {
          target.style.setProperty("--mx", `${Math.round(x)}px`);
          target.style.setProperty("--my", `${Math.round(y)}px`);
        }
      });
    };
    const onPointerLeave = () => { clear(current); current = null; };

    // The ambient light only drifts while someone can see it.
    const lights = [...document.querySelectorAll<HTMLElement>(".mk-light")];
    let lightsVisible = true;
    const playLights = () => {
      const state = lightsVisible && document.visibilityState === "visible" ? "running" : "paused";
      for (const light of lights) light.style.animationPlayState = state;
    };
    const lightObserver = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => {
      lightsVisible = entries.some((entry) => entry.isIntersecting);
      playLights();
    });
    for (const light of lights) lightObserver?.observe(light);

    // Anything reached by the keyboard or a link shows at once (FRD, F1.6).
    const reveal = (element: Element | null) => {
      for (let node = element; node && node !== main; node = node.parentElement) {
        if (node.matches("[data-reveal], [data-reveal-stagger]")) show(node);
      }
    };
    const onFocus = (event: FocusEvent) => reveal(event.target as Element);
    const onHash = () => reveal(location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null);

    start();
    onHash();
    main.addEventListener("focusin", onFocus);
    window.addEventListener("hashchange", onHash);
    document.addEventListener("visibilitychange", playLights);
    if (finePointer) {
      main.addEventListener("pointermove", onPointerMove, { passive: true });
      main.addEventListener("pointerleave", onPointerLeave);
    }
    const unsubscribe = subscribeMotion(() => (motionAllowed() ? start() : stop()));
    return () => {
      main.removeEventListener("focusin", onFocus);
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("visibilitychange", playLights);
      main.removeEventListener("pointermove", onPointerMove);
      main.removeEventListener("pointerleave", onPointerLeave);
      cancelAnimationFrame(pointerFrame);
      for (const timer of timers) clearTimeout(timer);
      lightObserver?.disconnect();
      clear(current);
      unsubscribe();
      stop();
    };
  }, [pathname]);

  return null;
}
