# FRD: Landing motion, smooth scroll and the hiding glass navbar

Status: draft for the author's approval (2026-12-02). Next: TDD.

## Summary

The [PRD](./PRD.md) asks for landing pages that feel alive instead of static, softer scrolling, a pointer cursor on every button and a navbar that gets out of the way. This FRD fixes what that means, testably:
- **Landing pages (all nine):** sections and screenshots enter as they scroll into view, cards and screenshots respond to the pointer with liquid glass highlights, and buttons respond when pressed.
- **Scrolling:** mouse-wheel and trackpad scrolling is eased on the landing pages and in the app.
- **Buttons:** every clickable control shows a pointer.
- **Navbar:** it hides when you scroll down and returns when you scroll up, always on liquid glass.
- **Reduced motion:** everything has a calm version for people who ask for less motion.

## Flows

**F1. A visitor reads a landing page**
1. The page loads. Everything in the first screen is visible at once; the heading reveal plays as today.
2. As the visitor scrolls, each section below the first screen fades and rises into place the first time it is at least 15% in view. Items inside it (cards, ticks, chips) follow one after another.
3. Screenshots drift slightly slower than the page as it scrolls (parallax), and tilt slightly toward the pointer when hovered.
4. Hovering a card lifts it and moves a soft glass highlight under the pointer.
5. Pressing a button or a link styled as a button gives a brief press.
6. The visitor uses find-in-page, follows an anchor link, or tabs through links: the target is visible and readable at once, never stuck in an unplayed entrance.

**F2. The navbar while reading**
1. At the top of the page the navbar sits on liquid glass.
2. Scrolling down past the first 80 px hides it with a smooth slide up.
3. Any scroll up brings it back with a smooth slide down, on the same glass.
4. It also comes back when the visitor returns to the top, when keyboard focus moves into it, or while its mobile menu is open; it never hides while the menu is open.

**F3. Scrolling in the app or on a landing page**
1. A mouse wheel or trackpad scroll moves the page with a short ease instead of jumping.
2. Touch scrolling, the keyboard (arrows, Page Up/Down, Space, Home, End), scrollbar dragging and anchor links behave as the browser does by default.
3. Scrolling inside a panel (a thread list, a menu, the command palette, a dialog) is native.

**F4. A visitor or member who asked for less motion**
1. The system "reduce motion" setting, or Commons' Settings → Appearance → Reduce motion, is on.
2. Nothing enters, drifts, tilts or slides: content is simply there. Scrolling is native. The navbar still hides and returns, without a slide.

**F5. Any page, any button**
1. Hovering any enabled button or button-like control shows the pointer cursor. Disabled ones show the not-allowed cursor.

Error, empty and permission-denied paths do not apply: the landing pages are public and static, and the app pages keep their existing states. If JavaScript fails or is slow, every landing page is fully visible and usable without motion (FR-12).

## Functional requirements

| ID | Requirement | PRD goal | Acceptance criteria |
| --- | --- | --- | --- |
| FR-1 | Sections below the first screen enter on scroll, once. | 1 | Given a landing page loaded at the top, when a section below the first screen becomes at least 15% visible, then it animates from opacity 0 and up to 24 px lower to its resting place in at most 600 ms, and does not animate again when scrolled past and back. |
| FR-2 | Items inside an entering section follow one after another. | 1 | Given a section with cards, ticks or chips, when it enters, then its items start at most 70 ms apart, and the last starts at most 350 ms after the first. |
| FR-3 | Content already on screen at load is never hidden for an entrance. | 1, 5 | Given any landing page at any of the three widths (desktop 1440, tablet 834, phone 390), when it loads, then every element in the first screen has opacity 1 by the time the heading reveal ends, with no scroll needed. |
| FR-4 | Screenshots drift with scroll (parallax). | 1 | Given a product screenshot in view, when the page scrolls, then the screenshot moves by at most 24 px relative to its section, using transform only. |
| FR-5 | Screenshots and cards respond to the pointer. | 1 | Given a device with a fine pointer that can hover, when the pointer moves over a screenshot, then it tilts toward the pointer by at most 4°; when it moves over a card, then the card lifts by at most 3 px and a soft liquid glass highlight follows the pointer. On leaving, both return to rest within 300 ms. Keyboard focus on a card gives the same lift. On touch devices, nothing tilts. |
| FR-6 | Buttons give a press response. | 1 | Given any button or link styled as a button on a landing page, when it is pressed, then it scales to between 0.96 and 0.98 and back within 200 ms. |
| FR-7 | More liquid glass on the landing pages. | 1 | Given the Home page, the closing call to action and the Features and Decisions highlight cards use the landing `.glass` surface, and the number of glass surfaces on screen at any scroll position stays at 12 or fewer (the existing cap). |
| FR-8 | One ambient light on the Home hero. | 1 | Given Home is open with motion allowed, the hero's glass light drifts slowly, and it pauses when the hero is out of view or the tab is hidden. It is the only landing animation that repeats. |
| FR-9 | Eased wheel and trackpad scrolling on page scroll. | 2 | Given motion is allowed and a landing or app page, when the page is scrolled with a wheel or trackpad, then it eases to its target, settling within 600 ms. Touch, keyboard, scrollbar dragging, find-in-page and anchor links behave natively, and scrolling inside a scrollable panel is not eased. |
| FR-10 | A pointer cursor on every clickable control. | 3 | Given any landing or app page, every visible enabled `button`, `[role="button"]`, `summary`, `select`, `label` for a checkbox or radio, and `a[href]` shows `cursor: pointer`; disabled ones (`:disabled` or `aria-disabled="true"`) show `cursor: not-allowed`. |
| FR-11 | The navbar hides on scroll down and returns on scroll up. | 4 | Given a landing page scrolled more than 80 px from the top, when the visitor scrolls down by more than 8 px, then the navbar slides fully out of view in 200–300 ms; when they scroll up by more than 4 px, it slides back in the same time. Within 80 px of the top, it is always shown. |
| FR-12 | The navbar stays when it is needed. | 4 | Given the navbar is hidden, when keyboard focus moves into it or the visitor reaches the top, then it shows; given the mobile menu is open, it never hides. |
| FR-13 | The navbar is always on liquid glass. | 4 | Given any scroll position where the navbar is visible (top, returning, mid-page), its bar has the landing liquid glass background, with the solid fallback when blur is unsupported or reduced transparency is on. This replaces the landing PRD's no-glass navbar (its FR-1). |
| FR-14 | Reduced motion gives a calm, complete page. | 5 | Given the system or Commons' reduce motion is on, then no entrance, parallax, tilt, ambient light or navbar slide runs; every element is at rest at full opacity on load; page scrolling is native; the navbar still hides and shows, instantly. |
| FR-15 | Pages work without the motion script. | 5 | Given JavaScript is disabled or has not loaded, every landing page section is visible at full opacity and every link works. |
| FR-16 | The app gets only eased scrolling and the cursor. | 2, 3 | Given a signed-in page, FR-9 and FR-10 apply; no new entrance, parallax or tilt is added to dashboard pages, and the dashboard's existing motion and glass tests still pass. |

## Non-functional requirements

| ID | Requirement | Measure |
| --- | --- | --- |
| NFR-1 | Only transform and opacity animate. | The existing landing performance test finds no animated property other than transform and opacity on all nine pages. |
| NFR-2 | Scrolling stays smooth. | Scrolling Home from top to bottom blocks the main thread for under 200 ms in total (existing test, now with eased scrolling and all new motion). |
| NFR-3 | Glass stays within budget. | At most 12 landing glass surfaces on screen at any scroll position (existing test); the navbar's glass counts toward it. |
| NFR-4 | Small script cost. | The motion and scrolling code adds at most 15 KB gzipped to the landing pages' JavaScript, and nothing to the first screen's HTML or CSS beyond the new rules. |
| NFR-5 | The first screen is not delayed. | No first-screen element waits for JavaScript to become visible (FR-3, FR-15). |
| NFR-6 | Accessible. | 0 axe violations on all nine pages in light and dark (existing test). Focused elements are never hidden behind the navbar (WCAG 2.4.11): anchor and focus scrolling leave room for it. Reduced motion as in FR-14 (WCAG 2.3.3). |
| NFR-7 | Cost. | $0: free, open source libraries only. |

## Permissions

The landing pages are public: everyone, signed in or not, gets the same behaviour. In the app, FR-9 and FR-10 apply to every role on every signed-in page; nothing here reads or changes data, so there is no tenant scoping.

| Action | Signed out | Member | Admin | Owner |
| --- | --- | --- | --- | --- |
| See landing motion and the hiding navbar | Yes | Yes | Yes | Yes |
| Eased scrolling and pointer cursor in the app | n/a | Yes | Yes | Yes |
| Turn motion off (Settings → Appearance) | System setting only | Yes | Yes | Yes |

## States and copy

No new words. The navbar keeps its links and menu labels. Motion has no loading or error state: if motion code fails, pages show at rest (FR-15).

## Out of scope

- From the PRD: new pages, copy, the logo, video, WebGL or 3D, and dashboard motion beyond scrolling and the cursor.
- Decided while writing: animated counters or numbers that are not real, scroll-jacking (pinned sections that hold the page), custom cursors, sound, and easing scrolling inside panels.

## Traceability

| PRD goal | Requirements |
| --- | --- |
| 1. Purposeful motion on every landing page | FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8 |
| 2. Eased scrolling | FR-9, FR-16 |
| 3. Pointer cursor everywhere | FR-10, FR-16 |
| 4. Hiding glass navbar | FR-11, FR-12, FR-13 |
| 5. Fast, accessible and tested | FR-3, FR-14, FR-15, NFR-1 to NFR-7 |
