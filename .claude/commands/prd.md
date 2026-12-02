# Write a PRD

Step 1 of 3 for every new multi-pull-request project: **PRD** (product) → `/frd` (functional requirements) → `/tdd` (technical design). No implementation pull request starts until all three are approved.

The PRD says *why* and *what*, in product language. It does not list detailed requirements (that is the FRD) or say how to build it (that is the TDD).

1. Ask for the project name and the problem it solves if `$ARGUMENTS` does not say.
2. Create `apps/commons/documentation/projects/<YYYY-MM-DD>-<kebab-name>/PRD.md` (today's date) with these sections:
   - **Problem** — who has it, and the evidence.
   - **Goals and non-goals.**
   - **Users and jobs** — who uses it and what they are trying to get done.
   - **Scope** — what is in this project, what is deferred, and to which horizon.
   - **Success measures** — how we will know it worked (observable, honest; no claims we cannot measure).
   - **Constraints** — budget ($0 hosting), platform, privacy, accessibility, performance.
   - **Risks and open questions.**
3. Ask the author to approve the PRD. Then run `/frd` for the same project.
4. Add the project to `apps/commons/documentation/commons-spec-map.md` under Projects, and to `ROADMAP-commons.md` if it changes a horizon.

Once approved the PRD is author-owned: the plan-guard hook asks before it is edited.
