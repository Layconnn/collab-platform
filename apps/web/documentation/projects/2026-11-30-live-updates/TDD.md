# TDD: Live updates (Technical Design Document)

Status: draft for approval · Date: 2026-11-30 · Issue: #257 · PRD: [PRD.md](./PRD.md) (#254) · FRD: [FRD.md](./FRD.md) (#256)

Step 3 of 3 (PRD → FRD → TDD). How Commons meets each requirement in the FRD.

## Context

- **Data fetching:** every page reads through tRPC queries cached by TanStack Query (`lib/trpc/query-client.ts`: `staleTime: 30_000`, `refetchOnWindowFocus: false`). Mutations already invalidate their own queries in the tab that made them (`hooks/use*.ts`).
- **Only polling today:** the notification feed and unread count, every 60 s (`hooks/useNotifications.ts`).
- **Writes:** services in `server/services/*` behind tRPC routers (`server/api/routers/*`), plus a few route handlers (`app/api/files`, invite join, digest, account erasure, unsubscribe). Membership checks live in `server/services/workspace.permissions.ts`.
- **Activity log:** `activity.service.ts` records most workspace changes, but not reactions, follows, files, invites, workspace deletion or anything personal (FRD change inventory). So it cannot be the single source of change notices.
- **Hosting:** Vercel Hobby (Fluid compute), Neon, Upstash Redis, all on free tiers.

## Design overview

**Notify, then refetch.** After a change is saved, the server publishes a tiny notice ("reply created in discussion D of workspace W, by user U") to a hosted real-time service. Every open dashboard tab is subscribed to the channels it may see. When a notice arrives, the tab looks up which cached queries that kind of change affects and invalidates only those; TanStack Query refetches the ones on screen through the existing, membership-checked queries. Content never travels through the real-time service.

Because a tab always refetches the latest state, notices need no ordering or deduplication: the page always ends equal to a fresh load (NFR-6).

```mermaid
flowchart LR
  subgraph Vercel
    M[tRPC mutation / route handler] -->|saves| DB[(Neon)]
    M -->|after commit: collected notices| P[publishChanges]
    T[live.token] -->|membership-scoped capability| A
    Q[tRPC queries] --> DB
  end
  P -->|REST batch publish| A[(Ably)]
  A -->|ws:W and user:U channels| C[LiveProvider in each tab]
  C -->|invalidate affected queries| RQ[TanStack Query cache]
  RQ -->|refetch visible queries| Q
  C -->|token request| T
```

## Choosing the transport

> **Updated 2026-12-01:** the Ably account is on per-user (MAU) pricing. Browsers use `@ably/pubsub-device` (the classic `ably` package is refused, error 40168), and server REST calls send `clientType=server` (#271). The arithmetic below reflects that.

Load assumption from NFR-2: 5 people, Commons open 8 h a day each (about 2 tabs), 200 changes a day in total, 30 days a month. Free allowances checked on 2026-11-30: Vercel Hobby 1M function invocations, 4 active CPU-hours and 360 GB-hours of provisioned memory a month; Upstash Redis 500K commands a month; Ably free (per-user, MAU pricing, rechecked 2026-12-01 when the account turned out to be on it) 500 monthly active users, 6M messages a month, 500 concurrent connections and 500 concurrent channels; Pusher Channels Sandbox 200K messages a day and 100 concurrent connections.

| Option | Monthly cost driver | Arithmetic | Verdict |
|---|---|---|---|
| **A. Smart polling** a cheap "changed since" endpoint every 2 s while visible (needed for 3 s p95) | Function invocations, Redis reads | 5 people × 8 h × 1,800 polls/h × 30 = **2.16M invocations** and as many Redis reads | Over the 1M invocation and 500K Redis allowances. Polling every 10 s fits but misses NFR-1. **Rejected.** |
| **B. Server-Sent Events from Vercel functions**, fed by Redis pub/sub | Provisioned memory while each stream is open; reconnects at the 300 s maximum duration | 5 × 8 h × 30 = **1,200 connection-hours**; at 0.5 GB that is 600 GB-hours; plus 1 Redis subscription per stream | Over the 360 GB-hour allowance, and Upstash connections would be held open. **Rejected.** |
| **C. Ably** (hosted WebSockets), server publishes over REST | Monthly active users (one per member's `clientId`, however many tabs or devices; server requests declared `clientType=server` are not counted), plus messages, connections and channels | **5 MAUs of 500** (100× headroom). Messages: publishes 200/day plus deliveries ≈ 200 × 8 subscribed tabs = 1,600/day, ≈ **54K messages/month** (≈ 0.9% of 6M). Peak connections ≈ 10 of 500; channels ≈ 3 workspaces + 5 users = 8 of 500. Vercel cost: token requests ≈ 10 tabs × 1 per 30 min × 8 h = 160/day, plus refetches ≈ 1,600 × 1.5 queries = 2,400/day, ≈ **77K invocations/month** (7.7% of 1M) | Fits every allowance with large headroom. **Chosen.** |
| D. Pusher Channels Sandbox | Messages per day, connections | Same traffic as C ≈ 1,800 messages/day of 200K; 10 connections of 100 | Also fits. Ably preferred: per-token channel capabilities (no per-channel auth round trip), token revocation for instant removal (NFR-7), 5× the connection allowance. Pusher is the fallback if Ably's terms change. |

**Privacy.** Ably sees channel names (opaque ids), notice kinds and ids, and the connecting user's id. No content, names or emails. The Privacy page and `docs/how-to-do-devops.md` list Ably as a processor (PR 1).

## Notices

```ts
// packages/validators/src/live.ts
type LiveNotice = {
  k: LiveKind;            // "comment.created", "decision.finalized", "membership.removed", …
  w?: string;             // workspace id (workspace channel)
  u?: string;             // user id (user channel)
  d?: string; c?: string; // discussion, comment
  x?: string;             // decision
  by?: string;            // actor user id, so a tab can skip announcing its own change
  at: number;             // server time (ms), for freshness measurement only
};
```

- **Kinds** are a closed Zod enum covering the FRD change inventory, for example `workspace.updated`, `workspace.deleted`, `membership.added|role|removed`, `invite.changed`, `storage.changed`, `discussion.created|updated|deleted|followed`, `comment.created|updated|deleted|pinned|reacted`, `discussion.reacted`, `decision.proposed|edited|finalized|replaced|deleted|review`, `notification.created|read`, `saved.changed`, `profile.changed`, `preferences.changed`, `session.changed`.
- **Channels:** `ws:<workspaceId>` for workspace changes, delivered to members; `user:<userId>` for personal changes. A change that matters to both (for example being removed) publishes to both.
- **Size:** under 300 bytes; ids only.

## Server

### Collecting and publishing (FR-1)

- `server/live/collector.ts`: an `AsyncLocalStorage` collector. Services call `live.emit(notice)` where they already know the ids (next to `recordActivity` where it exists, and in the services the activity log misses). Emitting is synchronous and cheap; nothing is sent yet.
- **After commit only:** a tRPC middleware on mutations opens a collector, runs the procedure, and **only if it resolves** calls `publishChanges(collected)`. A thrown error, and so a rolled-back transaction, publishes nothing (FR-1 negative case). Route handlers use `withLiveChanges(handler)`, the same wrapper.
- `server/live/publish.ts`: `publishChanges(notices)` groups notices by channel and sends **one** Ably REST batch request (`POST /messages?clientType=server` with the API key; no Ably server library). It never fails the request: errors are logged to Sentry and the mutation succeeds. Pages still catch up on visibility and reconnect.
- **Coalescing (NFR-3):** notices within one request are deduplicated by `(k, channel, ids)` before sending.

### Drivers

Like `NOTIFICATION_QUEUE_DRIVER`, `LIVE_DRIVER` selects the transport:

- `ably` (production, preview): needs `ABLY_API_KEY` (server only).
- `local` (development, CI, e2e): Redis pub/sub on the local Redis plus an SSE route `GET /api/live/stream` that exists **only** when `LIVE_DRIVER=local` (404 otherwise). Long-lived streams are fine locally and in CI. The client uses an `EventSource` instead of Ably; everything above the transport is shared.
- unset or misconfigured: live updates off. Pages behave as today, plus the catch-up rule (refetch on visible). The connection note says "Live updates paused" only if the driver was expected.

### Tokens and permissions (NFR-7)

- `live.token` (protected tRPC query, rate limited 30/min): reads the caller's memberships and returns an Ably **token request** with `clientId = userId`, TTL 30 min, and capability `{"user:<id>": ["subscribe"], "ws:<w1>": ["subscribe"], …}` for exactly the workspaces they belong to. Clients can never publish.
- **Membership changes:** adding a member publishes `membership.added` to `user:<id>`; the client re-authorizes to gain the new channel. Removing or leaving publishes `membership.removed` to both channels and **revokes** that user's tokens (Ably token revocation by `clientId`, which needs revocable tokens enabled on the key). The client disconnects, re-authorizes with the reduced capability, and shows the access-removed state (FR-16). Workspace deletion does the same for every member.
- Local driver: the SSE route resolves the same membership set per connection and filters Redis messages server-side, with the same tests.

## Client

### LiveProvider (FR-1, FR-17 to FR-19)

- Mounted once in `WorkspaceAppShell`, so every signed-in page has it and the landing pages do not load it (the Ably client is lazy-loaded with `import()` after first paint, keeping it out of the initial bundle).
- Connects with `authCallback → trpc.live.token`, subscribes to `user:<me>` and `ws:<id>` for each workspace in the sidebar list (re-subscribes when that list changes).
- **Visibility:** when the tab has been hidden for 60 s, it closes the connection (FR-19: zero requests while hidden). On `visibilitychange` to visible or `online`, it reconnects and runs **catch-up**: invalidate every active query once (FR-18). The same catch-up runs after any reconnect.
- **Connection note (FR-17):** `connected` → nothing; `disconnected` for 10 s → "Offline…"; `connecting` after being offline → "Reconnecting…"; driver failing while the network works → "Live updates paused…". Static text in the top bar, no animation (NFR-5).

### Rules: from notice to queries (FR-2, NFR-3)

- `lib/live/rules.ts`: a map `kind → (notice, utils) => invalidations[]`, using tRPC's typed `utils.<router>.<proc>.invalidate(input)` so a rule names exactly the queries it touches. Examples:
  - `comment.created` → `comment.listByDiscussion({ discussionId: d })`, `discussion.context({ id: d })`, `discussion.listByWorkspace({ workspaceId: w })`, `home.needsYou`, `home.pulse`, `activity.listByWorkspace({ workspaceId: w })`.
  - `decision.review` → `decision.getById({ id: x })`, `decisionReview.list({ decisionId: x })`, `decision.listByWorkspace({ workspaceId: w })`, `home.needsYou`.
  - `notification.created` → `notification.listForUser` (both the feed and the unread-only count query).
  - `preferences.changed` → `preferences.get` (and `PreferencesSync` re-applies theme, motion, density).
  - `session.changed` with the current session ended → sign out and go to `/login?signedOut=1` (FR-13).
- Invalidation only refetches queries that are mounted (`refetchType: "active"`), so unaffected pages make no request (FR-2). Inactive matching queries are marked stale and refetch on next view.
- **Coalescing:** invalidations are batched per animation frame and deduplicated by query key; repeated notices for the same key within 1 s collapse into one refetch (NFR-3).
- A unit test asserts every `LiveKind` has a rule and every rule names only real procedures (type-checked).

### Applying updates without jumps (FR-14, FR-15)

- **Scroll anchoring:** a `useScrollAnchor(listRef, itemKey)` hook records the first fully visible item and its offset before a data change commits (`useLayoutEffect` on the data reference) and restores the offset after, so content inserted above never moves what you read. Chrome's native `overflow-anchor` alone is not enough (Safari lacks it).
- **New-content pills:** `useNewItems(ids, viewportRef)` diffs incoming ids against ids already rendered; ids that land outside the viewport increment a pill ("2 new replies from Sam Adeyemi"), which scrolls to the first and clears when they intersect the viewport (`IntersectionObserver`). Lists (discussions, decisions) show the pill at the top unless scrolled to the top.
- **Drafts and focus:** composers keep their text in local state and are never keyed on server data (lesson from #233). A test asserts the caret and value survive an incoming update. Open menus and dialogs are not unmounted by refetches because they are keyed on stable ids.

### Gone and forbidden (FR-16)

- Queries that refetch to `NOT_FOUND` or `FORBIDDEN` after a `*.deleted` or `membership.removed` notice render the in-place states from the FRD instead of the error boundary. Composers switch to "can't be sent" and keep their text with a Copy button.

### Announcements (FR-20)

- `LiveAnnouncer`: one polite `aria-live` region in the shell. Rules may return an announcement; the announcer batches per 1.5 s ("3 new replies") and skips notices whose `by` is the current user.

## Security and privacy

| Threat | Handling |
|---|---|
| Subscribing to another workspace | Capabilities are minted per user from memberships; Ably rejects other channels. Local driver filters server-side. Tested both ways. |
| A removed member keeps listening | Token revocation by clientId at removal; capability shrinks on re-auth. Even before revocation lands, notices carry ids only, and refetches fail membership checks. Tested. |
| Publishing forged notices | Clients get subscribe-only capability; only the server key publishes. |
| Leaking content | Notices are ids and kinds; Zod schema rejects anything else at publish time. |
| Token abuse | `live.token` is authenticated, rate limited and short-lived. |
| Key leakage | `ABLY_API_KEY` server-only in `server/env.ts`, never sent to the client; secret scan in CI. |

## Performance

- Bundle: Ably's modular client loaded lazily in the shell only; the landing pages are unaffected (checked by the existing landing performance test).
- Main thread: invalidations batched per frame; NFR-5 adds a performance test receiving 20 notices in 10 s with total blocking time under 200 ms.
- Server: one Ably request per mutation at most (batched). Refetches are limited to active queries.

## Alternatives considered

- **Polling and SSE on Vercel:** rejected on cost (table above).
- **Supabase Realtime or Pusher:** both fit the free tiers. Pusher is the documented fallback; Supabase would add a second database platform for no gain.
- **Sending content in notices** to skip refetches: faster, but it would push tenant content through a third party and duplicate permission logic. Rejected (NFR-7).
- **Using the activity log as the source** (a database trigger or outbox reader): misses personal and several workspace changes, and needs a worker. Rejected in favour of explicit emits next to each change.

## Test plan

| Requirement | Suite | Test |
|---|---|---|
| FR-1 | `server/live/*.test.mjs` (node:test, fake publisher) | Each mutation in the change inventory emits the expected notice once; a failing or rolled-back mutation emits none; route handlers too. |
| FR-2, NFR-3 | `lib/live/rules.test.ts` (Vitest) | Every kind has a rule; a reaction on another page invalidates nothing active; 5 notices for one key within 1 s cause one refetch. |
| FR-3 to FR-13, NFR-1 | `e2e/live.spec.ts` (Playwright, `LIVE_DRIVER=local`) | Two browser contexts per page; the change appears without reload; time to visible recorded, p95 ≤ 3 s over 20 changes. Uses `e2e/helpers/twoSessions.ts`. |
| FR-14, FR-15 | `e2e/live.spec.ts` | Scroll offset of the anchored reply within 2 px; draft, caret and focus unchanged; pill count and jump. |
| FR-16 | `e2e/live.spec.ts` | Delete while open, remove member while open: states shown, draft kept, send disabled. |
| FR-17 to FR-19 | `e2e/live.spec.ts` | `context.setOffline(true)` shows Offline after 10 s and recovers; hidden tab (page visibility emulation) makes no requests for 2 min; catch-up within 3 s. |
| FR-20 | Vitest (`LiveAnnouncer`) + axe in e2e | Grouped announcement text; nothing for own changes. |
| FR-21 | Vitest + docs | Declaring a new kind with the helper requires a rule (type error otherwise); checklist in the PR template. |
| NFR-4 | `e2e/a11y.spec.ts` | Pills, notes and gone states pass axe in light and dark. |
| NFR-5 | `e2e/performance.spec.ts` | 20 notices in 10 s: TBT < 200 ms; no endless animation. |
| NFR-6 | `e2e/live.spec.ts` | After a burst of shuffled and duplicated notices, page content equals a fresh reload. |
| NFR-7 | `server/live/token.test.mjs`, `e2e/live.spec.ts` | Capability lists only member workspaces; a non-member cannot subscribe (local driver); removed member receives nothing further. |
| NFR-8 | CI timing | The live spec runs in parallel shards if it adds more than 3 minutes. |

## Rollout

1. **The maintainer creates a free Ably app** and an API key with *subscribe and publish* and **revocable tokens enabled**, then adds `ABLY_API_KEY` and `LIVE_DRIVER=ably` to Vercel (Production and Preview). Steps go in `docs/how-to-do-devops.md` with PR 1.
2. No database migrations.
3. Each PR ships behind the driver: without `ABLY_API_KEY`, production behaves as today, so PRs can merge to `dev` before the key exists.
4. The Privacy page and its unit test list Ably as a processor (PR 1); the Changelog gets an entry at release.
5. **Back out:** unset `LIVE_DRIVER` in Vercel; pages fall back to today's behaviour plus catch-up on focus.

## Delivery plan

Each PR keeps the app working on its own. Issues are created after this TDD is approved.

| # | Pull request | Covers |
|---|---|---|
| 1 | `Commons: Live Updates: publish change notices after every save` — collector, middleware, `withLiveChanges`, notice schema, Ably and local drivers, `live.token`, env, devops and Privacy docs, server tests for the full inventory | FR-1, NFR-3 (server), NFR-7 |
| 2 | `Commons: Live Updates: connect each tab and refresh what changed` — `LiveProvider`, rules registry, coalescing, visibility and catch-up, connection note, Inbox polling removed, `twoSessions` helper, first e2e (Inbox and Home) | FR-2, FR-7, FR-8, FR-17 to FR-19 |
| 3 | `Commons: Live Updates: a live discussion page` — thread updates, scroll anchoring, new-reply pill, announcer, drafts kept, deleted states | FR-3, FR-14, FR-15, FR-16, FR-20 |
| 4 | `Commons: Live Updates: live lists, overview and Home` — discussions and decisions lists with pills, overview, Home | FR-4, FR-6, FR-7, FR-9 |
| 5 | `Commons: Live Updates: a live decision page` — reviews, actions follow state, deleted state | FR-5, FR-16 |
| 6 | `Commons: Live Updates: members, settings and access changes` — members, invites, settings, sidebar, token revocation and access-removed state | FR-10, FR-11, FR-16, NFR-7 |
| 7 | `Commons: Live Updates: saved, search and your account across tabs` — saved, search in place, profile, preferences, sessions and sign-out elsewhere | FR-12, FR-13 |
| 8 | `Platform: Live Updates: live updates by default for every feature` — freshness measurement (NFR-1), burst performance test (NFR-5), reload-equality test (NFR-6), PR template checklist and `docs/how-to-add-an-entity.md` section, ARCHITECTURE subdomain "Live Updates" | FR-21, NFR-1, NFR-5, NFR-6, NFR-8 |
