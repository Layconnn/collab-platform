# TDD: Landing motion, smooth scroll and the hiding glass navbar

Status: draft for the author's approval (2026-12-02).

## Context

- [PRD](./PRD.md), [FRD](./FRD.md).
- **Code involved:**
  - `app/(marketing)/layout.tsx` and the nine pages under `app/(marketing)/`;
  - `components/marketing/MarketingShell.tsx` (sticky header, active-link glass pill, mobile menu), `landing.tsx` (`Card`, `Ticks`, `Chip`), `ProductShot.tsx`, `TextReveal.tsx`;
  - `styles/globals.css`: the landing `.glass`, `--mk-*` tokens, `.mk-light` drift, `.mk-page-enter`, the reduced-motion blocks and the `:root[data-motion="reduce"]` rules from Settings → Appearance;
  - `components/settings/PreferencesSync.tsx`, which sets `data-motion` on `<html>`;
  - the app shell, `components/shell/WorkspaceAppShell.tsx`.
- **Tests that must keep passing:**
  - `e2e/performance.spec.ts`: transform/opacity only, at most 12 glass surfaces on screen, nothing infinite under reduced motion, under 200 ms blocking while scrolling Home, dashboard glass rules;
  - `e2e/a11y.spec.ts`;
  - the marketing Vitest suites.

## Design overview

CSS does almost all of the work, with JavaScript added only where CSS cannot do it:

- **Entrances (FR-1 to FR-3):** CSS transitions on `[data-reveal]`, switched on by one `IntersectionObserver` in a small client component, `MotionRoot`.
- **Parallax (FR-4):** CSS scroll-driven animations (`animation-timeline: view()`), with no JavaScript and composited. Browsers without them simply show no parallax.
- **Pointer tilt and the glass highlight (FR-5):** one delegated `pointermove` listener writes CSS variables in a `requestAnimationFrame`.
- **Press (FR-6):** CSS `:active`.
- **Eased scrolling (FR-9):** [Lenis](https://github.com/darkroomengineering/lenis) (MIT, about 4 KB gzipped), wheel-only, in a `SmoothScroll` client component mounted in both the marketing layout and the app shell.
- **The cursor (FR-10):** one base rule in `globals.css`.
- **The navbar (FR-11 to FR-13):** a `useHideOnScroll` hook in `MarketingShell` that toggles a `data-hidden` attribute, with CSS doing the slide.
- **Reduced motion:** one helper, `motionAllowed()`, reads both the media query and `data-motion` and keeps everything off when either asks for less. The CSS rules sit inside `@media (prefers-reduced-motion: no-preference)` and `:root:not([data-motion="reduce"])`.

framer-motion (already a dependency, unused on these pages) is not used: its runtime alone is about 30 KB gzipped, which would break NFR-4.

```mermaid
flowchart TB
  subgraph Layout["app/(marketing)/layout.tsx"]
    MS["MarketingShell<br/>useHideOnScroll → header[data-hidden]"]
    MR["MotionRoot (client)<br/>IntersectionObserver → [data-reveal].is-in<br/>pointermove → --mx --my --tilt-x --tilt-y"]
    SS1["SmoothScroll (client)<br/>Lenis, wheel only"]
  end
  subgraph App["WorkspaceAppShell"]
    SS2["SmoothScroll (client)"]
  end
  CSS["globals.css<br/>reveal · stagger · parallax (view timeline) · tilt · glass highlight · press · navbar slide · cursor"]
  PM["motionAllowed()<br/>prefers-reduced-motion + html[data-motion]"]
  MR --> CSS
  MS --> CSS
  PM --> MR
  PM --> SS1
  PM --> SS2
  PM --> MS
```

## Data model

None. No Prisma changes and no migrations.

## APIs

None. No tRPC procedures or routes change.

## Background work and caching

None.

## Client

### `lib/motion.ts`
- `motionAllowed(): boolean`: false when `matchMedia("(prefers-reduced-motion: reduce)")` matches or `document.documentElement.dataset.motion === "reduce"`.
- `subscribeMotion(callback)`: calls back when either changes. It uses a `MutationObserver` on `data-motion` and the media query's `change` event, so turning Reduce motion on in Settings takes effect without a reload.
- `navbarNext(state, { y, previousY, menuOpen, focusInside })`: a pure function returning `"shown" | "hidden"`:
  - always shown when `y <= 80`, the menu is open or focus is inside;
  - hidden after a downward move of more than 8 px;
  - shown after an upward move of more than 4 px;
  - otherwise unchanged.

### Entrances: `MotionRoot` in `components/marketing/MotionRoot.tsx` (FR-1 to FR-3, FR-15)
- **Mounting:** mounted once in the marketing layout around the page content.
- **Which elements enter:**
  - sections opt in with `data-reveal`, and lists whose children should follow one after another with `data-reveal-stagger`;
  - `Card`, `Ticks`, `Chip` and `ProductShot` render these attributes, so most pages need only a few attribute additions;
  - Terms and Privacy have no sections, so their long-form text enters as one block.
- **On mount, when motion is allowed:**
  - every `[data-reveal]` already intersecting the viewport gets `is-in` first, in the same frame;
  - then `<html>` gets `mk-motion`.
  - CSS hides `[data-reveal]` only under `html.mk-motion :not(.is-in)`, so content in the first screen is never hidden (FR-3), and without JavaScript nothing is hidden (FR-15).
- **Entering on scroll:** an `IntersectionObserver` (threshold 0.15) adds `is-in` and stops observing that element (FR-1: once).
- **Hash links and find-in-page:**
  - a `hashchange` listener adds `is-in` to the target's section before scrolling;
  - a capture-phase `focusin` listener adds it to the focused element's section;
  - entrances hide with opacity only (never `display`, `visibility` or `content-visibility`), so find-in-page still matches the text, and the observer reveals it as it scrolls in.
- **CSS:**
  - `[data-reveal]`: `opacity: 0; transform: translateY(24px)`, transitioning to `none` over 560 ms with `--ease-out-soft`;
  - stagger: `--i` is set inline by the component, with `transition-delay: min(calc(var(--i) * 60ms), 300ms)` (FR-2: at most 70 ms apart, the last starting at most 350 ms after the first).

### Parallax: in `ProductShot` (FR-4)
- **Where:** `.mk-parallax` is set on the screenshot frame.
- **How:** `@supports (animation-timeline: view())`, with `animation: mk-parallax linear both; animation-timeline: view(); animation-range: cover;` and keyframes from `translateY(24px)` to `translateY(-24px)`.
- **Measurement:** the 24 px is the most it moves relative to its section, measured as the difference from the static layout.

### Pointer tilt and glass highlight (FR-5)
- **Listener:** in `MotionRoot`, only when `matchMedia("(hover: hover) and (pointer: fine)")` matches and motion is allowed.
  - one passive `pointermove` on the document;
  - it finds the nearest `[data-tilt]` or `[data-glow]` and, in one `requestAnimationFrame`, sets these CSS variables on it:
    - `--mx` and `--my` (the pointer position as a percentage);
    - `--tilt-x` and `--tilt-y` (clamped to ±4°);
  - `pointerleave` clears them.
- **Screenshots (`ProductShot`, `[data-tilt]`):** `transform: perspective(1200px) rotateX(var(--tilt-y)) rotateY(var(--tilt-x))`, with a 300 ms transition back to rest.
- **Cards (`Card`, `[data-glow]`):**
  - they gain the `.canopy-lift`-style hover lift (at most 3 px);
  - a `::before` layer holds a fixed-size radial gradient in the `--lg-highlight` colour, moved to the pointer with `transform: translate(var(--mx), var(--my))`; it fades in on hover and on `:focus-within`;
  - only transform and opacity change, so NFR-1 still holds.

### Press (FR-6)
- In landing CSS: `.mk-press:active { transform: scale(0.97); }` with a 120 ms transition.
- It is applied to the landing button styles (the CTA links and the navbar's buttons).

### More glass (FR-7)
- **New glass surfaces:**
  - the closing call-to-action band on Home;
  - the highlight cards on Features and Decisions.
- **Ambient light:** the Home hero keeps its existing `.mk-light` drift (FR-8). `MotionRoot` sets `animation-play-state: paused` on it with an `IntersectionObserver` and on `visibilitychange`.
- **Budget:** the cap of 12 glass surfaces on screen is checked by the existing test at every 600 px scroll step; the navbar's new glass counts toward it.

### Eased scrolling: `SmoothScroll` in `components/common/SmoothScroll.tsx` (FR-9, FR-16)
- **Setup:** `new Lenis({ smoothWheel: true, syncTouch: false, lerp: 0.12, wheelMultiplier: 1, anchors: { offset: -88 } })`, run with `requestAnimationFrame`.
  - Touch, keyboard, scrollbar dragging and find-in-page stay native, because Lenis only intercepts wheel events.
  - It is created only when `motionAllowed()`, and destroyed when that changes.
- **Panels are not eased:** scroll panels opt out with `data-lenis-prevent`, applied to:
  - the command palette list, dialogs and menus (the shared `Dialog`, `Menu` and popover components);
  - the discussion composer's textarea;
  - any `overflow: auto` container the TDD's audit finds (a Playwright check lists scrollable elements without the attribute).
- **Conflict with "keep my place":** the live-updates `useScrollAnchor` calls `window.scrollBy`. While Lenis is running, calls go through `lenis.scrollTo(target, { immediate: true })`, exposed by a small `scrollByAnchor` helper, so anchoring and easing don't fight.
- **Settling (FR-9):** with `lerp` 0.12 at 60 fps, a wheel step settles to within 1 px in about 35 frames (under 600 ms).
- **Mounting:** in the marketing layout and in `WorkspaceAppShell`.

### Cursor (FR-10)
In `globals.css` `@layer base`:
```css
button:not(:disabled), [role="button"]:not([aria-disabled="true"]), summary, select:not(:disabled),
label:has(> input[type="checkbox"], > input[type="radio"]), label[for], a[href] { cursor: pointer; }
button:disabled, [aria-disabled="true"], select:disabled { cursor: not-allowed; }
```
Tailwind utilities such as `cursor-text` still win, because they sit in a later layer.

### Navbar (FR-11 to FR-13)
- **The hook:** `useHideOnScroll({ menuOpen })` in `MarketingShell`.
  - It listens to `scroll` (passive), and also to Lenis's scroll event when present.
  - It computes `navbarNext` in a `requestAnimationFrame` and sets `data-hidden` on `<header>`.
  - A `focusin` on the header forces it shown.
- **The slide:** `header[data-hidden="true"] { transform: translateY(calc(-100% - 16px)); }` with `transition: transform 240ms var(--ease-out-soft)`. Under reduced motion, `transition: none` (FR-14).
- **Glass (FR-13):** the header's inner bar gets the landing `.glass` surface (blur up to 22 px, `--lg-*` fills, sheen), with the existing solid fallbacks. The active-link pill keeps its glass inside the glass bar, using a stronger fill so it still reads.
- **Focus room (NFR-6):** `html { scroll-padding-top: 88px; }` on marketing pages, so anchors and focused elements are not hidden behind the bar.

## Security and privacy

No data, network calls or new third parties at runtime: Lenis is bundled from npm, not loaded from a CDN. No tracking of pointer or scroll; the values live only in CSS variables. The dependency is checked by the existing audit and secret-scan job.

## Performance

- **NFR-1:** the existing test reads `document.getAnimations()` on every page; parallax, reveal, tilt, press and the navbar use transform and opacity only. The glass highlight moves a pseudo-element with transform.
- **NFR-2:** the existing "scrolling Home" test now runs with Lenis active. Its wheel scrolling goes through `page.mouse.wheel`, so it exercises the eased path.
- **NFR-3:** the existing glass cap test.
- **NFR-4:** a new check in the CI build step compares the gzipped size of the landing route chunk containing `MotionRoot` and `SmoothScroll` against the `dev` baseline, recorded in the PR (limit +15 KB).
- **NFR-5:** a Playwright test loads each page with JavaScript disabled and checks every `[data-reveal]` has opacity 1.

## Alternatives considered

- **framer-motion `whileInView` and `useScroll`:** expressive, but about 30 KB gzipped plus React re-renders on scroll. CSS and one observer do the same here for under 2 KB.
- **CSS `scroll-behavior: smooth` alone:** it eases only programmatic and anchor scrolling, not the wheel, which is what the author asked for.
- **Writing our own wheel easing:** Lenis already handles trackpad momentum, nested scroll prevention and anchors; ours would be riskier for no saving.
- **A navbar shown only at the top:** rejected by the author, who wants it back on any scroll up.
- **GSAP ScrollTrigger:** its license is free now, but it is heavier than needed and would add a second motion system.

## Test plan

| Requirement | Suite | Test |
| --- | --- | --- |
| FR-1, FR-2 | `e2e/landing-motion.spec.ts` | On Home, a section below the fold starts at opacity 0 and ends at 1 after scrolling to it; its cards' `transition-delay` values step by ≤ 70 ms and stop at ≤ 350 ms; scrolling away and back does not animate again. |
| FR-3 | `e2e/landing-motion.spec.ts` | On all nine pages at 1440, 834 and 390 px, every element in the first screen has opacity 1 after 1.2 s, with no scroll. |
| FR-4 | `e2e/landing-motion.spec.ts` | A screenshot's transform changes as the page scrolls, by ≤ 24 px. |
| FR-5 | `e2e/landing-motion.spec.ts` | Hovering a screenshot gives a rotate of ≤ 4°; hovering a card gives a lift of ≤ 3 px and sets `--mx`; with touch emulation, no tilt. |
| FR-6 | Vitest `MarketingShell.test.tsx` and `landing` tests | Button-styled links carry `mk-press`. |
| FR-7, NFR-3 | `e2e/performance.spec.ts` (existing) | At most 12 glass surfaces on screen at each step on all pages. |
| FR-8 | `e2e/landing-motion.spec.ts` | The hero light's animation is paused when scrolled out of view, and it is the only infinite animation on landing pages. |
| FR-9 | `e2e/landing-motion.spec.ts` | Two wheel events move the page over several frames, not in one jump; keyboard End reaches the bottom at once; scrolling inside the command palette list is unchanged. |
| FR-10 | `e2e/landing-motion.spec.ts` | On all landing pages and the Home, discussion and settings app pages, every visible enabled control from the selector list computes `cursor: pointer`; disabled ones compute `not-allowed`. |
| FR-11, FR-12 | Vitest `lib/motion.test.ts` | `navbarNext` cases: top, down 9 px, up 5 px, small moves, menu open, focus inside. |
| FR-11, FR-12, FR-13 | `e2e/landing-motion.spec.ts` | The navbar is hidden after scrolling down and shown after scrolling up; tabbing to it shows it; its bar has a backdrop filter at the top and after returning. |
| FR-14 | `e2e/landing-motion.spec.ts` and `performance.spec.ts` | With reduced motion (media and Settings), no `[data-reveal]` starts hidden, no Lenis instance exists, nothing infinite runs, and the navbar has no transition. |
| FR-15, NFR-5 | `e2e/landing-motion.spec.ts` | With JavaScript disabled, every `[data-reveal]` has opacity 1 on all nine pages. |
| FR-16 | `e2e/performance.spec.ts` (existing dashboard test) | No endless animation and at most 4 glass surfaces on the dashboard. |
| NFR-1, NFR-2 | `e2e/performance.spec.ts` (existing) | Transform and opacity only; under 200 ms blocking while scrolling Home. |
| NFR-4 | CI build step | Landing chunk size compared to `dev`, in the PR. |
| NFR-6 | `e2e/a11y.spec.ts` (existing) | 0 violations light and dark; a test that tabs to an element near the top checks it is not under the navbar. |

## Rollout

- No flags or migrations. Each pull request ships behind nothing and is safe to release alone.
- **Changelog entry** at release: "The landing pages move: sections enter as you scroll, screenshots respond to your pointer, and the navbar slides away while you read. Scrolling is smoother everywhere, and every button shows it is clickable."
- **Canvas boards** for the landing pages are updated with the new navbar on glass (desktop, tablet and phone, light and dark).
- **Back out:** revert the pull request. Motion is additive CSS and two client components, and eased scrolling disappears when `SmoothScroll` is removed.

## Delivery plan

| PR | Title | Covers |
| --- | --- | --- |
| 1 (#293) | Platform: Design System: pointer cursor on every control and eased scrolling (FR-9, FR-10) | FR-9, FR-10, FR-16, `lib/motion.ts` (`motionAllowed`), `SmoothScroll`, `data-lenis-prevent` audit, `useScrollAnchor` helper |
| 2 (#294) | Commons: Landing: a navbar that hides on scroll, always on glass (FR-11) | FR-11, FR-12, FR-13, `navbarNext`, scroll padding |
| 3 (#295) | Commons: Landing: sections enter as you scroll (FR-1) | FR-1, FR-2, FR-3, FR-6, FR-14, FR-15, `MotionRoot` |
| 4 (#296) | Commons: Landing: screenshots and cards respond to the pointer, with more glass (FR-4) | FR-4, FR-5, FR-7, FR-8, NFR-4 check, canvas boards |

Approved by the author on 2026-12-02; issues #293 to #296.
