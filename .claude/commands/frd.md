# Write an FRD

Step 2 of 3: `/prd` → **FRD** (functional requirements) → `/tdd`. Start only from an approved PRD.

The FRD says exactly *what the product must do*, testably, without choosing an implementation.

1. Find the project folder from `$ARGUMENTS` (or ask). Read its `PRD.md`.
2. Create `FRD.md` beside it with:
   - **Summary** — one paragraph, linking the PRD.
   - **Flows** — numbered steps per user flow, including empty, loading, error and permission-denied paths.
   - **Functional requirements** — a table with stable IDs (`FR-1`, `FR-2`, …): requirement, the PRD goal it serves, and **acceptance criteria** written as Given / When / Then.
   - **Non-functional requirements** — `NFR-1`, …: performance budgets, accessibility (WCAG 2.2 AA, light and dark), security, privacy, reliability. Each measurable.
   - **Permissions** — a table of actions × roles (owner, admin, member, signed out), with tenant scoping stated.
   - **States and copy** — the words for empty, error and success states.
   - **Out of scope** — carried from the PRD, plus anything decided while writing.
   - **Traceability** — PRD goal → FR/NFR IDs.
3. Ask the author to approve the FRD. Then run `/tdd` for the same project.

Requirement IDs are stable: never renumber; retire one with "Withdrawn" and a reason. Once approved the FRD is author-owned (plan-guard).
