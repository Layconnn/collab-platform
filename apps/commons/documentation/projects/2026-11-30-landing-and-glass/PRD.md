# PRD: Landing pages and liquid glass

Status: proposed 2026-11-30 · Horizon 1 · Issue #236 · Design approved on the canvas ("Landing" page, round 2)

## Problem

Commons has one landing page, and it describes an earlier product: discussions, replies and notifications. It says nothing about decision records, reviews, search, the digest, files, edit history or Settings, which are most of what ships today. A team evaluating Commons cannot find what it does, how it is secured, what changed recently or where it is going.

The author also wants the product to feel more refined: a liquid glass material on the landing pages, a subtler version in the dashboard, and a navbar whose active page moves like liquid when switching pages.

Evidence:

- **One page for 28 features.** The vision lists 28 live features; the landing page shows three.
- **No trust pages.** No security, privacy or terms page, which a team checks before signing up.
- **No sense of momentum.** Building in public is a strength (daily LinkedIn posts, releases most days) with no changelog or roadmap on the site.

## Goals

1. Nine landing pages by the end of Horizon 1: Home, Features, Decisions, Security, Changelog, Roadmap, About, Terms and Privacy, each in light and dark, desktop to phone.
2. A shared navbar with no glass behind it; the active page sits on a liquid glass pill that stretches as it slides to the next page in about 240 ms; page content cross-fades.
3. Liquid glass as a design system material: rich on the landing pages, subtle in the dashboard (top bar, command palette, menus, dialogs, toasts).
4. Fast pages: animation limited to transform and opacity, a cap on glass surfaces, nothing animating off screen or behind the dashboard, all checked by tests.
5. Landing pages stay current: every later feature updates them in the same stream of work.

## Non-goals

- Pricing, customers, blog and help centre (later horizons, when Commons charges or has customers).
- A logo (on hold; the letter tile stays).
- A content management system: pages are code, reviewed like code.
- Marketing analytics or cookies.

## Requirements

| ID | Requirement |
| --- | --- |
| FR-1 | A marketing layout shared by every landing page: navbar (Product, Decisions, Security, Changelog, Roadmap, Sign in, Get started; a menu on phones), footer with every page, theme control, skip link. |
| FR-2 | The navbar has no glass background. The active link sits on a glass pill that slides to the next link with a liquid stretch in about 240 ms when the page changes; content cross-fades through View Transitions in about 180 ms. With reduced motion, the pill moves without stretching and nothing fades. |
| FR-3 | Liquid glass tokens and utilities in the design system: `glass` (landing), `glass-subtle` (dashboard), light and dark values, and solid fallbacks for `prefers-reduced-transparency` and browsers without `backdrop-filter`. |
| FR-4 | Home: headline, the real product inside a glass frame with two status chips, the loop, decisions, discussions, eight feature cards, security, three true numbers, a call to action. |
| FR-5 | Features: every live feature by pillar beside a real screen, and what comes next. |
| FR-6 | Decisions: decision records in depth (proposals, reviews, supersession, revision history) with examples. |
| FR-7 | Security: two-step sign-in, sessions and the security log, encryption of secrets, private files, rate limits, data export and closing, accessibility. Every claim matches the code. |
| FR-8 | Changelog: releases newest first, each with what shipped; written from the merged pull requests. |
| FR-9 | Roadmap: the seven horizons, what is live and what is next, matching the vision. |
| FR-10 | About, Terms and Privacy: plain language; Privacy states what is collected, where it is stored, and how to export or delete it. |
| FR-11 | Dashboard glass: the top bar over scrolling content, the command palette, menus, dialogs and toasts use the subtle material; no moving lights in the dashboard. |
| NFR-1 | Performance: only transform and opacity animate; at most 12 glass surfaces in a landing viewport and 4 in the dashboard; no infinite animation runs in the dashboard; infinite landing animations pause off screen and stop with reduced motion. A Playwright test checks each rule, and total blocking time while scrolling Home stays under 200 ms on a production build. |
| NFR-2 | Every page passes the WCAG 2.2 AA audit in light and dark; text over glass keeps AA contrast. |
| NFR-3 | Every page lands on the canvas in desktop, tablet and phone, light and dark. |

## Delivery plan

| PR | Title | Covers |
| --- | --- | --- |
| 1 (#236) | `Platform: Design System: PRD for landing pages and liquid glass` | this document |
| 2 (#237) | `Platform: Design System: liquid glass and the landing layout` | FR-1 to FR-3, NFR-1 tests |
| 3 (#238) | `Commons: Landing: a new Home` | FR-4 |
| 4 (#239) | `Commons: Landing: Features and Decisions` | FR-5, FR-6 |
| 5 (#240) | `Commons: Landing: Security, Changelog and Roadmap` | FR-7 to FR-9 |
| 6 (#241) | `Commons: Landing: About, Terms and Privacy` | FR-10 |
| 7 (#242) | `Platform: Design System: subtle glass in the dashboard` | FR-11 |
