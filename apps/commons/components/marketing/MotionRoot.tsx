"use client";

import { useEffect, useLayoutEffect } from "react";

import { motionAllowed, subscribeMotion } from "@/lib/motion";

// Sections enter as they scroll into view (landing motion FRD, FR-1 to FR-3,
// FR-14, FR-15). Runs before paint on every landing page: it tags the page's
// sections (data-reveal) and its card grids and tick lists
// (data-reveal-stagger), marks everything already on screen as in, and only
// then turns motion on (html.mk-motion), so the first screen never hides.
// Without JavaScript or with reduced motion nothing is tagged hidden.

// useLayoutEffect warns during server rendering; this only runs in the browser.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const STAGGER_LIMIT = 6;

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
    const show = (element: Element) => {
      element.classList.add("is-in");
      observer?.unobserve(element);
    };

    const start = () => {
      if (observer || !motionAllowed() || typeof IntersectionObserver === "undefined") return;
      tag(main);
      for (const element of targets()) if (inView(element)) element.classList.add("is-in");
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
    const unsubscribe = subscribeMotion(() => (motionAllowed() ? start() : stop()));
    return () => {
      main.removeEventListener("focusin", onFocus);
      window.removeEventListener("hashchange", onHash);
      unsubscribe();
      stop();
    };
  }, [pathname]);

  return null;
}
