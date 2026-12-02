# Commons Spec Map

Where to find each document about Commons. Product and architecture documents live here, next to the app; repository-wide how-tos live in [`docs/`](../../../docs).

## Product

- [PRODUCT-commons.md](./PRODUCT-commons.md) — vision, core values, constraints, out of scope
- [ROADMAP-commons.md](./ROADMAP-commons.md) — phases, projects and gates

## Architecture

- [ARCHITECTURE-commons.md](./ARCHITECTURE-commons.md) — system boundary and the subdomains used in pull request titles

## Investigations and issues

Dated documents named `YYYY-MM-DD-<investigation|issue|incident>-<topic>.md`:

- [2026-11-19-investigation-codebase-audit.md](./2026-11-19-investigation-codebase-audit.md)

## Projects

Multi-pull-request work lives in `projects/YYYY-MM-DD-<name>/`. Since 2026-11-30 each project has a `PRD.md` (product), an `FRD.md` (requirements with stable IDs such as `FR-1`, `NFR-1`, and acceptance criteria) and a `TDD.md` (Technical Design Document with the delivery plan); earlier projects have a `PRD.md` only.

- [2026-11-23 Event log, universal search and Cmd-K](./projects/2026-11-23-search-and-activity/PRD.md) — Horizon 1, delivered: event log #78, recent activity #79, search index #80, search page #81, Cmd-K palette #82, live palette results (this project's last pull request); released in #116.
- [2026-11-24 Markdown, reactions, follow and pin](./projects/2026-11-24-markdown-reactions-follow-pin/PRD.md) — Horizon 1, delivered: PRD #118, Markdown #124, reactions #125, follow and mute #126, pinned replies #127, saved items #129; released in #130.
- [2026-11-24 The daily digest email](./projects/2026-11-24-daily-digest/PRD.md) — Horizon 1, delivered: PRD #135, builder and preview #139, daily sending #140, preferences and unsubscribe (this project's last pull request).
- [2026-11-23 The new Home](./projects/2026-11-23-home/PRD.md) — Horizon 1, delivered: needs you #93, pulse #94, decided this week #95, Home page #96, pulse time-zone fix #98, workspace cards #99, first run and create dialog #100; released in #101.
- [2026-11-25 File uploads](./projects/2026-11-25-file-uploads/PRD.md) — Horizon 1, delivered: PRD #144, private storage in R2 #148, discussions and replies #149, decisions and counts #150; released in #151.
- [2026-11-25 Invite links](./projects/2026-11-25-invite-links/PRD.md) — Horizon 1, delivered: PRD #154, service and tests #158, Members page #159, join page (this project's last pull request).
- [2026-11-25 The dashboard redesign ("Canopy")](./projects/2026-11-25-dashboard-redesign/PRD.md) — Horizon 1, delivered: PRD #165, tokens #178, shell #179, overlays #180, Home #182 and #183, discussions #184 and #185, decisions #187 to #189, workspace #190 and #191, search and saved #192, form fields #194, settings layout #195, accessibility audit #197.
- [2026-11-26 Edit history on messages](./projects/2026-11-26-edit-history/PRD.md) — Horizon 1, delivered: PRD #202, revisions and history endpoints #203, history dialog (this project's last pull request).
- [2026-11-27 Settings](./projects/2026-11-27-settings/PRD.md) — Horizon 1, planned: PRD #206, then #207 to #215.
- [2026-11-30 Live updates](./projects/2026-11-30-live-updates/PRD.md) — pulled forward from Horizon 3 into Horizon 1: every signed-in page shows teammates' changes without a refresh, and every later feature updates live by default. Delivered: PRD #254, FRD #256, TDD #258; publish #267, connect #268, discussion #269, Ably device library for MAU accounts #271, lists #272, decision #274, members and access #275, account and search #276, live by default (this project's last pull request). Every later feature updates live (checklist in the PR template).
- [2026-12-02 Landing motion](./projects/2026-12-02-landing-motion/PRD.md) — the landing pages gain scroll entrances, hover responses and more liquid glass; eased scrolling in the app and on the landing pages; a pointer cursor on every button; a navbar that hides on scroll down and returns on scroll up, always on glass. PRD #285, FRD and TDD #291.
- [2026-11-24 Decision reviews](./projects/2026-11-24-decision-reviews/PRD.md) — Horizon 1, delivered: PRD #106, reviewers and answers #111 (the migration), resets and the finalize gate #112, Review section #113, notifications, Home, lists and activity (this project's last pull request).

## Operations

- [Development setup, CI and notification delivery](../../../docs/DEVELOPMENT.md)
- [Deployment](../../../docs/DEPLOYMENT.md)
- [How to work with Git & GitHub](../../../docs/how-to-work-with-git-github.md)
- [How to finish a pull request](../../../docs/how-to-finish-pr.md)
- [How to do DevOps on Vercel](../../../docs/how-to-do-devops.md)
- [How to add an entity](../../../docs/how-to-add-an-entity.md)
- Agent skills, commands and hooks: [`CLAUDE.md`](../../../CLAUDE.md) and `.claude/`

## Design

- [Design system](../../../docs/DESIGN_SYSTEM.md)
- [Marketing architecture](../../../docs/MARKETING_ARCHITECTURE.md)
