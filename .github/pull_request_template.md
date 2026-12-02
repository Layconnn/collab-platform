<!--
Title: Product: Subdomain: task in that subdomain
  Commons: Decision Records: supersede finalized decisions with a linear replacement history
  Platform: CI: run every test suite and scan dependencies and secrets
No conventional-commit prefixes. See docs/how-to-work-with-git-github.md.
-->

<!-- First line: Closes #N (the issue this pull request completes). -->

<!-- Optional: > Draft: what must happen before this is ready. Stacked on #N; merge #N first. -->
<!-- Optional: Addresses: FR-1, NFR-2 -->

What changes for users or developers, and why, in two or three sentences.

## Changes

- 

## Validation

- <!-- Checks actually run and their results. -->
- <!-- What was not verified (for example: not exercised in a deployed environment). -->

## Review notes

- [ ] If this changes the shape of the system (a service, store, queue, provider or deployment step), the diagram in `apps/commons/documentation/ARCHITECTURE-commons.md` is updated.
- [ ] **Live by default:** every change this PR makes emits a live notice (`emitLive` or `recordActivity`), every new query is covered by a rule in `apps/commons/lib/live/rules.ts`, and a two-session test in `e2e/live.spec.ts` shows a second session seeing it without a reload. See "Live updates" in `docs/how-to-add-an-entity.md`.

- <!-- Decisions, risks, follow-ups, anything a reviewer must look at explicitly. -->

## Screenshots

<!-- Required for visible UI changes; delete for non-UI work. Host review-only images as draft release assets. -->
