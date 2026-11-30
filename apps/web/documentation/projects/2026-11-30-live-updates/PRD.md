# PRD: Live updates

Status: draft for approval · Author: the Commons maintainer · Date: 2026-11-30 · Issue: #253

Step 1 of 3 (PRD → FRD → TDD). This document says why and what. The FRD will list each requirement with acceptance criteria; the TDD will choose the technology.

## Problem

Commons shows a page as it was when it loaded. When a teammate replies, reviews a proposal, finalizes a decision or joins a workspace, nobody else sees it until they reload or navigate away and back.

Evidence from the code today:

- The query client keeps data for 30 seconds and never refetches when a tab regains focus (`lib/trpc/query-client.ts`: `staleTime: 30_000`, `refetchOnWindowFocus: false`).
- Only two queries poll: the notification feed and the unread count, every 60 seconds (`hooks/useNotifications.ts`). Everything else changes only when *you* change it.
- So two people reading the same discussion cannot see each other's replies, a reviewer's approval does not appear on the author's open decision page, and Home's "Needs you" goes stale while it is open.

This breaks the core loop for a team: a discussion feels empty, people reload out of habit, or they go back to chat to say "I replied". Slack, Notion and GitHub all show changes as they happen; Commons needs to as well to be taken seriously by a team.

## Goals

1. **Every signed-in page shows teammates' changes without a refresh**: new and edited replies, reactions, pins, reviews, decision status, new discussions and decisions, members, notifications and Home.
2. **It is fast enough to feel live**: a change appears for others within a few seconds while their tab is visible.
3. **It never disrupts what you are doing**: no jump in scroll position, no lost draft, no layout shift; new content that would move the page is announced, not forced in.
4. **One shared mechanism**: every future feature plugs into it by declaring what changed, so live updates are the default for everything built from now on.
5. **It stays free to run** within the current free tiers.

## Non-goals

- **Presence and typing indicators** ("Sam is viewing", "Lee is typing"). They belong with real-time chat in Horizon 3.
- **Collaborative editing** of the same text at the same time (Horizon 4).
- **Offline mode** or syncing changes made while offline.
- **Live updates on the public landing pages.** They show no member data.
- **Push notifications** to phones or the desktop when Commons is closed.

## Users and jobs

- **A member reading a discussion** wants to see a teammate's reply the moment it is posted, so the conversation feels alive.
- **A proposal author** wants to see reviews arrive and know when the rule is met, so they can finalize without refreshing.
- **A reviewer** wants Home's "Needs you" to gain a new review request without a reload, and lose it once it is handled elsewhere.
- **A workspace manager** wants the members list, invites and settings to reflect what another admin just changed.
- **Anyone with the app open in two tabs or on two devices** wants their own change in one to show in the other.

## Scope

In this project:

- Live updates on every signed-in page: Home, Inbox, workspace overview, discussions list and discussion page, decisions list and decision page, members, workspace settings, search results already shown, Saved, and Settings pages that show shared data (sessions).
- A quiet indicator of connection state (live, reconnecting, offline) that does not demand attention.
- For changes that would move what you are reading (for example new replies above your position), a "New replies" pill to jump to them instead of inserting them under your cursor.
- Respect for your own edits: an incoming change never overwrites a draft you are typing.
- Permission safety: you receive only changes to things you can already see.
- A pattern and checklist so every future feature adds live updates as part of its definition of done.

Deferred:

- Presence, typing indicators and live cursors: Horizon 3.
- Collaborative editing: Horizon 4.
- Delivery to closed apps (push): later, if teams ask for it.

## Success measures

- **Freshness:** a change made by one member appears for another member viewing an affected page within 3 seconds at the 95th percentile while their tab is visible, measured by an end-to-end test with two browser sessions.
- **Coverage:** every signed-in page in the scope above has a two-session test proving it updates without a reload.
- **No disruption:** in those tests, scroll position and unsent drafts are unchanged after an update.
- **Cost:** running costs stay at $0 on the current free tiers for a test team of 5 people using Commons all day; the TDD shows the arithmetic.
- **Efficiency:** a tab in the background does no regular network work; it catches up within a few seconds of becoming visible.
- **Adoption of the pattern:** every feature PR after this project includes a live-update test (tracked in review).

## Constraints

- **Budget:** $0. Vercel Hobby (serverless functions with a maximum duration, no long-lived server), Neon PostgreSQL, Upstash Redis (free tier with a command budget), all on free tiers. A third-party real-time service is acceptable only on a free tier that covers the success measures, and only if it keeps tenant data private.
- **Security and privacy:** the server checks workspace membership before sending any change, exactly as it does for reads; a removed member stops receiving changes at once. Messages carry as little as possible, ideally only "what changed", with the data itself fetched through the existing checked queries.
- **Accessibility:** WCAG 2.2 AA. Announcements of new content use polite live regions and never steal focus; motion follows the dashboard rules (subtle, no endless animation, reduced motion respected).
- **Performance:** the dashboard rules in `e2e/performance.spec.ts` still hold: no endless animation, at most four glass surfaces, quiet glass.
- **Reliability:** if live updates are unavailable, every page still works as it does today, and catches up when they return.

## Risks and open questions

- **Serverless limits.** Vercel functions cannot hold connections open indefinitely, and the free tier limits invocations and duration. The TDD must compare at least: smart polling of a cheap "what changed since" endpoint, Server-Sent Events with reconnects, and a free hosted real-time service (for example Ably or Pusher), with cost arithmetic for each.
- **Redis budget.** Fan-out through Upstash spends commands; the design must stay well within the free allowance.
- **Over-fetching.** Refreshing whole lists on every change could multiply database load; the TDD should refresh only the queries a change affects.
- **Ordering and duplicates.** Changes can arrive out of order or twice; applying them must be safe either way.
- **Existing event log.** Every change is already written once to the append-only activity log (`activity.service.ts`). Can it be the single source of "what changed" for live updates, or do some changes (reactions, pins, reads) not reach it?
- **Testing.** Two-session end-to-end tests are slower; CI time must stay reasonable.
