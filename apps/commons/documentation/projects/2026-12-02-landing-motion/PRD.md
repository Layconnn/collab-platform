# PRD: Landing motion, smooth scroll and the hiding glass navbar

Status: draft for the author's approval (2026-12-02). Next: FRD, then TDD.

## Problem

The nine public pages shipped in release 281 ([landing pages and liquid glass PRD](../2026-11-30-landing-and-glass/PRD.md)) are correct, fast and accessible, but the author's verdict after using them is that they feel **too static and not interactive**. Today the only motion is a heading reveal (`TextReveal`), a short content fade and the active-link glass pill. Sections, screenshots and cards appear all at once and do nothing when you hover or scroll past them. The bar we are aiming at (Slack, Notion, GitHub, Linear) uses motion to guide the eye and make the product feel alive.

Three smaller problems the author raised with it:

- **Scrolling feels sharp.** Each wheel notch jumps the page. The author wants a subtle, eased scroll in the app and on the landing pages.
- **Buttons do not show a pointer.** Tailwind 4 dropped `cursor: pointer` from buttons, so most of the ~200 buttons in the app and landing pages show the arrow cursor, which reads as "not clickable".
- **The navbar always takes space.** It stays pinned while reading. The author wants it to hide when scrolling down and come back when scrolling up, and to **always** have a liquid glass background when it is visible. This replaces the previous PRD's choice of a navbar with no glass behind it (its FR-1).

## Goals and non-goals

Goals:

1. Every landing page has purposeful motion: sections and screenshots that enter as you scroll to them, things that respond to hover and pointer, and more liquid glass where it helps.
2. Scrolling is gently eased on landing pages and in the signed-in app.
3. Every button and button-like control on every page shows the pointer cursor.
4. The landing navbar hides on scroll down and returns on scroll up, smoothly, with a liquid glass background whenever it is visible.
5. All of this stays fast, accessible and tested: the existing landing performance and accessibility tests keep passing, and new tests cover the new behaviour.

Non-goals:

- No new pages, copy rewrite or logo (the logo stays on hold).
- No motion in the signed-in app beyond eased scrolling and the cursor fix: the dashboard keeps its quieter motion rules.
- No video, WebGL or 3D scenes.

## Users and jobs

- **Visitors deciding whether to try Commons** want the product to feel modern and well made, and to understand it quickly. Motion that points at the right thing helps; motion that delays reading hurts.
- **Members using the app** want scrolling that feels smooth and controls that clearly look clickable.
- **People who asked for less motion** (system setting or Commons' Reduce motion) must get a calm page with the same content and no smooth-scroll hijacking.

## Scope

In this project:

- Scroll-triggered entrances, hover and pointer responses, and extra liquid glass across all nine landing pages.
- Eased (smooth) scrolling on landing pages and in the signed-in app, off for reduced motion.
- A global pointer cursor for buttons and button-like controls (app and landing).
- The hide-on-scroll navbar with a permanent glass background.
- Tests for all of the above, and updated canvas boards.

Deferred:

- Google and GitHub sign-in: the next project, with its own PRD.
- Motion in dashboard pages beyond scrolling and the cursor (later horizon, if wanted).

## Success measures

- The author reviews the preview and agrees the pages no longer feel static.
- Every landing page has at least one scroll-triggered entrance and one hover or pointer response, checked by a test.
- Every visible `button`, `[role="button"]`, link styled as a button and `summary` shows `cursor: pointer`, checked by a test across the landing pages and the main app pages.
- The navbar hides after scrolling down and is visible again after scrolling up, with a glass background in both its top-of-page and returning states, checked by a test.
- With reduced motion, nothing animates for longer than an instant, scrolling is native, and the navbar does not slide.
- The existing landing performance tests still pass: only transform and opacity animate, nothing animates forever, glass stays under its cap, and scrolling Home blocks the main thread for under 200 ms in total. Accessibility checks report 0 violations.

## Constraints

- **Budget:** $0. framer-motion is already a dependency; a smooth-scroll library, if used, must be free, small and open source.
- **Performance:** animate only transform and opacity; no layout-triggering animation; respect the existing glass cap; no long main-thread tasks while scrolling.
- **Accessibility:** WCAG 2.2 AA. Reduced motion is honoured from both the system setting and Commons' setting. Keyboard scrolling, anchor links, find-in-page and focus moving into view must keep working with eased scrolling. Content is readable without any animation running.
- **Platform:** Next.js 16 App Router, Tailwind 4, the existing design tokens and glass classes, light and dark.

## Risks and open questions

- **Smooth scrolling can feel worse than native** on trackpads, touch screens and with assistive tech. Proposal: ease mouse-wheel scrolling only, leave touch and keyboard native, and turn it off under reduced motion. The FRD fixes the exact behaviour.
- **More glass costs performance** on low-end devices. The existing cap stays, and the FRD says where new glass goes.
- **A hiding navbar can hide the way out.** It must reappear on any scroll up, when a link inside it is focused, and at the top of the page.
- **Too much motion delays reading.** Entrances must be short and must never hide content that is already in view on load.
- Open: does eased scrolling also apply inside scrolling panels in the app (thread lists, the command palette), or only to the page? Proposal: only the page.
