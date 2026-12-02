# How to Add an Entity

An entity in Commons runs through every layer. Follow the closest existing example: `Decision` for versioned, revisioned records; `Comment` for tenant-scoped children; `Notification` for idempotent writes.

## 1. Model (`apps/commons/prisma/schema.prisma`)

- Use `String @id @default(cuid())`, `createdAt` and `updatedAt`.
- Every tenant-owned row carries `workspaceId` with a relation to `Workspace` (`onDelete: Cascade`) and an index that starts with `workspaceId`.
- When another table must reference the row within the same workspace, add `@@unique([workspaceId, id])` and use a composite foreign key, as `Decision` does with `Discussion`.
- Decide `onDelete` deliberately: `Cascade` for owned children, `SetNull` for historical references that keep a snapshot label (see `createdByLabel`).

## 2. Migration

```bash
pnpm -C apps/commons exec prisma migrate dev --create-only --name <change>
```

Migrations apply in the alphabetical order of their folder names, so two migrations made on the same day must sort in the order they were written: name a later one so it sorts after the earlier (for example `20261127_user_preferences_notifications` after `20261127_user_preferences`), or use a full timestamp. CI applies every migration to a clean database and catches a wrong order. Review the generated SQL. Add constraints Prisma cannot express (CHECK constraints, deferrable foreign keys) by hand with a comment explaining why, and mention them in a comment above the model. CI fails if the migrated database and `schema.prisma` disagree.

## 3. Validators (`packages/validators/src/<entity>.ts`)

- One Zod schema per procedure input; trim and bound every string; ids are `z.string().cuid()`.
- Export the inferred types; add the file to `src/index.ts`, to the `exports` map in `packages/validators/package.json`, and to the alias list in `apps/commons/vitest.config.ts`.

## 4. Service (`apps/commons/server/services/<entity>.service.ts`)

- Check membership and role first with `requireWorkspaceAction` (or a locked membership read inside a transaction for multi-step mutations).
- Throw `AppError`; return `NOT_FOUND` for resources in other workspaces when the subdomain hides existence.
- Put related writes in one `prisma.$transaction`; use a version column and `updateMany` with the expected version for concurrent edits.
- Invalidate every Redis key the write affects; never trust a cached record without re-checking membership.
- Enqueue notifications after the write, inside `try/catch`, with a stable dedupe key.

## 5. Router (`apps/commons/server/api/routers/<entity>.router.ts`)

Keep it thin: a rate-limit guard per procedure, the Zod input, and `execute(() => service.method(ctx.user.id, input))`. Register the router in `server/api/root.ts`.

## 6. Client

Add a hook in `apps/commons/hooks/use<Entity>.ts` that wraps `trpc.<entity>.*`, invalidates affected queries on success, and refreshes access state on `FORBIDDEN`, `UNAUTHORIZED` or `NOT_FOUND`. Forms use React Hook Form with the shared schema.

## 7. Tests

- Service and security behavior: `apps/commons/server/api/<entity>.security.test.mjs` with Prisma and Redis faked in memory, including non-member, wrong-role and foreign-tenant cases.
- Database constraints: a real-database suite like `server/db/decision.schema.integration.test.mjs`.
- Components: Vitest tests next to the component.

Add every new suite to the `apps/commons/package.json` scripts and to `.github/workflows/ci.yml`.

## 7a. Live updates (every change, by default)

Commons updates every open page when data changes ([live updates TDD](../apps/commons/documentation/projects/2026-11-30-live-updates/TDD.md)). A new entity joins in three steps:

1. **Emit.** Changes recorded with `recordActivity` already publish a notice. For anything else, call `emitLive({ k, w | u, d?, c?, x?, by })` from `server/live/publish.ts` where the change happens. Inside a tRPC mutation it is published only if the mutation succeeds. Add a kind to `LIVE_KINDS` in `packages/validators/src/live.ts` if none fits; notices carry ids, never content.
2. **Refresh.** Add the kind to `LIVE_RULES` in `apps/commons/lib/live/rules.ts`, naming exactly the queries it affects (narrowed by `workspaceId`, `discussionId` or `decisionId`). `test:live` fails if a kind has no rule or a rule names a procedure that does not exist.
3. **Prove it.** Add a two-session test to `e2e/live.spec.ts` with the helpers in `e2e/helpers/live.ts` (`signUp`, `sharedWorkspace`, `waitUntilLive`, `expectLive`): one session changes something, the other sees it without a reload.

Lists that grow while someone reads use `useScrollAnchor` and `useNewItems` (`lib/live/useLiveThread.ts`) so nothing jumps, and pages that can disappear while open say so in place (FR-16).

## 8. Documentation

Add the entity's subdomain to `apps/commons/documentation/ARCHITECTURE-commons.md` if it is new, and link any project PRD from the spec map.
