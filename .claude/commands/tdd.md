# Write a TDD (Technical Design Document)

Step 3 of 3: `/prd` → `/frd` → **TDD**. Start only from an approved FRD. (Test-first implementation of a change is `/test-first`.)

The TDD says *how* Commons will meet each requirement, so every pull request in the plan is small and predictable.

1. Find the project folder from `$ARGUMENTS` (or ask). Read `PRD.md`, `FRD.md`, `ARCHITECTURE-commons.md` and the code the project touches.
2. Create `TDD.md` beside them with:
   - **Context** — links to the PRD and FRD; the current code paths involved.
   - **Design overview** — the approach in a paragraph and a diagram (Mermaid) of the moving parts.
   - **Data model** — Prisma changes, migrations (additive first; backfills; how they run through `migrate-production.yml`), indexes, tenant scoping.
   - **APIs** — tRPC procedures or routes: input (Zod in `@repo/validators`), output, errors, permission checks, rate limits.
   - **Background work and caching** — jobs, schedules, Redis keys and their invalidation.
   - **Client** — pages and components, state, loading and error handling, motion and glass within the design rules.
   - **Security and privacy** — threats considered and how each is handled.
   - **Performance** — budgets from the NFRs and how they are measured.
   - **Alternatives considered** — and why they lost.
   - **Test plan** — for each FR/NFR, the suite and the test that proves it (unit, real-database, Playwright, a11y, performance).
   - **Rollout** — flags, migrations order, release notes (Changelog entry), how to back out.
   - **Delivery plan** — the pull requests, each with a `Commons: Subdomain: task (FR-n)` title and the FR/NFR IDs it covers.
3. After the author approves the TDD, create one issue per pull request with `/issue` (steps 1–4, without creating branches), write each issue number into the delivery plan, and start the first with `/test-first`.

Once approved the TDD is author-owned (plan-guard).
