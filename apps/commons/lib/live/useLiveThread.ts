"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { scrollPageBy } from "@/lib/motion";

// Keeping the reader's place while a live list changes (live updates FR-14,
// FR-15). Items carry data-live-id; the hooks find them in the container.

type Anchor = { id: string; top: number } | null;

function itemsIn(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>("[data-live-id]")];
}

// Where an element sits in the window, from layout alone: replies animate in
// with a small transform, which getBoundingClientRect would include and
// which would then be "corrected" once the animation ends.
function layoutTop(element: HTMLElement) {
  let top = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
  return top - window.scrollY;
}

// Remembers the first item visible at the top of the window and, after the
// list re-renders, scrolls by however much that item moved, so content added
// or removed above never moves what you are reading.
export function useScrollAnchor(containerRef: RefObject<HTMLElement | null>, version: unknown) {
  const anchor = useRef<Anchor>(null);

  useEffect(() => {
    let frame = 0;
    const record = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const container = containerRef.current;
        if (!container) return;
        const first = itemsIn(container).find((element) => layoutTop(element) + element.offsetHeight > 0);
        anchor.current = first ? { id: first.dataset.liveId!, top: layoutTop(first) } : null;
      });
    };
    record();
    window.addEventListener("scroll", record, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", record);
    };
  }, [containerRef]);

  const restore = useCallback(() => {
    const container = containerRef.current;
    const saved = anchor.current;
    if (!container || !saved) return;
    const element = container.querySelector<HTMLElement>(`[data-live-id="${CSS.escape(saved.id)}"]`);
    if (!element) return;
    const moved = layoutTop(element) - saved.top;
    if (Math.abs(moved) >= 1) scrollPageBy(moved);
  }, [containerRef]);

  // After the list re-renders with new data.
  useLayoutEffect(restore, [restore, version]);

  // And whenever the thread changes size later (an image or avatar loading,
  // text wrapping after fonts load), which a data change alone would miss.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => restore());
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, restore]);
}

export type NewItem = { id: string; from: string; own: boolean };

// Counts items that arrived after the first load, were not written by the
// viewer, and are out of sight. Choosing the pill scrolls to the first;
// seeing them clears it.
export function useNewItems(containerRef: RefObject<HTMLElement | null>, items: NewItem[], ready: boolean, onArrive?: (arrived: NewItem[]) => void) {
  const known = useRef<Set<string> | null>(null);
  const arrive = useRef(onArrive);
  useEffect(() => { arrive.current = onArrive; });
  const [unseen, setUnseen] = useState<NewItem[]>([]);

  useEffect(() => {
    if (!ready) return;
    if (known.current === null) {
      known.current = new Set(items.map((item) => item.id));
      return;
    }
    const arrived = items.filter((item) => !known.current!.has(item.id));
    for (const item of items) known.current.add(item.id);
    const fromOthers = arrived.filter((item) => !item.own);
    if (fromOthers.length) arrive.current?.(fromOthers);
    const container = containerRef.current;
    const outOfSight = arrived.filter((item) => {
      if (item.own) return false;
      const element = container?.querySelector<HTMLElement>(`[data-live-id="${CSS.escape(item.id)}"]`);
      if (!element) return true;
      const box = element.getBoundingClientRect();
      return box.top > window.innerHeight || box.bottom < 0;
    });
    if (outOfSight.length) setUnseen((current) => [...current, ...outOfSight]);
  }, [items, ready, containerRef]);

  // Clears each one as it scrolls into view.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !unseen.length || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const seen = new Set(entries.filter((entry) => entry.isIntersecting).map((entry) => (entry.target as HTMLElement).dataset.liveId));
      if (seen.size) setUnseen((current) => current.filter((item) => !seen.has(item.id)));
    });
    for (const item of unseen) {
      const element = container.querySelector(`[data-live-id="${CSS.escape(item.id)}"]`);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [containerRef, unseen]);

  const jump = useCallback(() => {
    const first = unseen[0];
    const element = first ? containerRef.current?.querySelector<HTMLElement>(`[data-live-id="${CSS.escape(first.id)}"]`) : null;
    element?.scrollIntoView({ block: "center" });
    element?.querySelector<HTMLElement>("article")?.focus({ preventScroll: true });
  }, [containerRef, unseen]);

  return { unseen, jump };
}

// "1 new reply" / "3 new replies" / "2 new replies from Sam Adeyemi".
export function newRepliesLabel(unseen: NewItem[]) {
  const count = unseen.length;
  const people = new Set(unseen.map((item) => item.from));
  const noun = count === 1 ? "new reply" : "new replies";
  return people.size === 1 ? `${count} ${noun} from ${[...people][0]}` : `${count} ${noun}`;
}

// Keeps a list in the order it was first shown while live updates refresh it
// (FR-12): items update in place, deleted ones go, new ones join at the end.
// A new resetKey (another search) starts a fresh order.
export function useStableOrder<T>(items: T[], keyOf: (item: T) => string, resetKey: string): T[] {
  const [order, setOrder] = useState<{ resetKey: string; keys: string[] }>({ resetKey, keys: [] });
  const byKey = new Map(items.map((item) => [keyOf(item), item]));
  const previous = order.resetKey === resetKey ? order.keys : [];
  const kept = previous.filter((key) => byKey.has(key));
  const added = items.map(keyOf).filter((key) => !kept.includes(key));
  const keys = [...kept, ...added];
  if (order.resetKey !== resetKey || keys.join("|") !== order.keys.join("|")) setOrder({ resetKey, keys });
  return keys.map((key) => byKey.get(key)!);
}
