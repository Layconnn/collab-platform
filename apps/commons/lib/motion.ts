// Motion preferences shared by the landing pages and the app (landing motion
// TDD). Motion runs only when neither the system setting nor Settings →
// Appearance → Reduce motion (html[data-motion="reduce"]) asks for less.

const REDUCE = "(prefers-reduced-motion: reduce)";

export function motionAllowed() {
  if (typeof window === "undefined") return false;
  if (document.documentElement.dataset.motion === "reduce") return false;
  return !window.matchMedia?.(REDUCE).matches;
}

// Calls back whenever either preference changes, so turning Reduce motion on
// in Settings takes effect without a reload. Returns an unsubscribe.
export function subscribeMotion(callback: () => void) {
  const query = window.matchMedia?.(REDUCE);
  query?.addEventListener("change", callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    query?.removeEventListener("change", callback);
    observer.disconnect();
  };
}

// The page-level smooth scroller while one is running, so code that moves the
// page (keeping a reader's place, FR-14 of live updates) moves it through the
// scroller instead of fighting it.
type PageScroller = { actualScroll: number; resize: () => void; scrollTo: (target: number, options: { immediate: boolean }) => void };
let pageScroller: PageScroller | null = null;

export function setPageScroller(scroller: PageScroller | null) {
  pageScroller = scroller;
}

export function scrollPageBy(distance: number) {
  if (!pageScroller) return window.scrollBy(0, distance);
  // The page may have just grown (a new reply above): measure it again, or
  // the scroller clamps the move to the old height.
  pageScroller.resize();
  pageScroller.scrollTo(pageScroller.actualScroll + distance, { immediate: true });
}

// The landing navbar (landing motion FRD, FR-11 and FR-12): always shown near
// the top, while its menu is open or while focus is inside it; hidden after
// scrolling down more than 8 px; shown again after scrolling up more than
// 4 px. Smaller moves keep the current state, so a shaky trackpad does not
// make it flicker.
export type NavbarState = "shown" | "hidden";
export const NAVBAR_TOP = 80;

export function navbarNext(state: NavbarState, input: { y: number; previousY: number; menuOpen: boolean; focusInside: boolean }): NavbarState {
  if (input.y <= NAVBAR_TOP || input.menuOpen || input.focusInside) return "shown";
  const moved = input.y - input.previousY;
  if (moved > 8) return "hidden";
  if (moved < -4) return "shown";
  return state;
}
