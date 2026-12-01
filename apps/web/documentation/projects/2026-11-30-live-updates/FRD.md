# FRD: Live updates

Status: draft for approval · Date: 2026-11-30 · Issue: #255 · PRD: [PRD.md](./PRD.md) (#254)

Step 2 of 3 (PRD → FRD → TDD). This document says exactly what Commons must do, testably. It does not choose the technology; the TDD does.

## Summary

Every signed-in page updates by itself when something it shows changes, for every member allowed to see that change, within 3 seconds while the tab is visible. Updates never move what you are reading, never touch what you are typing, and say what happened in words when it matters. Background tabs stay quiet and catch up when shown. One mechanism serves every page, and every later feature joins it.

Terms used below:

- **Change**: anything a member does that another page could show: a reply posted, a review answered, a member removed, a notification created.
- **Viewer**: a signed-in member with a page open, in any tab or on any device.
- **Affected page**: a page that shows something the change alters.

## Flows

### 1. A reply appears while you read

1. Maya and Sam both have the discussion "Which queue should notifications use?" open.
2. Sam posts a reply.
3. Within 3 seconds Maya's page shows it in the thread, in place, with no reload.
4. If the reply lands below what Maya can see, the page does not scroll; a "1 new reply" pill appears at the bottom of the thread. Choosing it scrolls to the reply.
5. If Maya was typing in the composer, her draft, cursor and focus are unchanged.
6. Screen readers hear "1 new reply from Sam Adeyemi" once, politely.

### 2. A review arrives on your proposal

1. Maya has her proposal open; Lee approves it from Home.
2. Within 3 seconds Maya's review section shows Lee as approved and the progress moves ("2 of 2 approved").
3. If the rule is now met, the Finalize action becomes available without a reload.
4. Lee's own Home loses the review card, in every tab he has open.

### 3. Something you are looking at is deleted or taken away

1. Sam has a decision open; an admin deletes it.
2. Sam's page replaces the record with "This decision was deleted" and a link back to Decisions. Nothing else on the page breaks.
3. If Sam is removed from the workspace instead, every page of that workspace he has open says "You no longer have access to Platform" with a link to Home, and the workspace leaves his sidebar.
4. If he was typing, his draft stays visible and can be copied; sending it is disabled with the reason.

### 4. The connection drops and returns

1. Maya's laptop loses its network.
2. Within 10 seconds a quiet "Offline" note appears in the top bar; nothing else changes and the page stays usable for reading.
3. When the network returns, the note reads "Reconnecting…", then disappears; within 3 seconds the page shows everything that changed while she was away.
4. If live updates cannot be reached but the network works, the page keeps working; the note says "Live updates paused" and the page catches up whenever they resume.

### 5. A tab in the background

1. Maya leaves a discussion open in a background tab for an hour.
2. That tab makes no regular network requests while hidden.
3. When she returns to it, it shows every change from that hour within 3 seconds, with the same no-jump rules as flow 1.

### 6. Your own change in another tab

1. Maya has Settings open in two tabs and switches to dark mode in one.
2. The other tab switches too, within 3 seconds.
3. If she signs out in one tab, or signs a session out from Settings → Sessions on another device, the signed-out tab goes to the sign-in page within 3 seconds.

### 7. A developer adds a feature

1. A new feature changes data that some pages show.
2. The developer declares the change once (what kind, which workspace or user it concerns, which item).
3. Pages that show that data update without further code; the PR includes a two-session test.

## Functional requirements

Each requirement is testable. Freshness is "within 3 seconds while the tab is visible" unless stated (NFR-1).

| ID | Requirement | PRD goal | Acceptance criteria |
|---|---|---|---|
| FR-1 | **One change feed.** Every change listed in FR-3 to FR-13 is published once, from the server, after it is saved. | 4 | Given any change in the inventory below, when it is saved, then exactly one change notice is published, and none is published if the save fails or is rolled back. |
| FR-2 | **Refresh what is affected, and only that.** A viewer's page refreshes only the data the change alters. | 1, 4 | Given a viewer on the decisions list, when a reaction is added to a reply, then the decisions list makes no request. Given a viewer on that discussion, then only the thread data refreshes. |
| FR-3 | **Discussion page.** New, edited and deleted replies (at any depth), reactions, pins and unpins, files, edits to the discussion itself, decisions proposed from it, follow counts and participants update in place. | 1 | Given two sessions on the same discussion, when one posts a reply, edits it, reacts, pins it and deletes it, then the other shows each step within 3 s without reload. |
| FR-4 | **Discussions list.** New, edited and deleted discussions, reply counts, last reply, participants and linked decision status update. New discussions appear at the top only if the list is scrolled to the top; otherwise a "New discussions" pill appears. | 1, 3 | Given two sessions on the list, when one starts a discussion, then the other shows it (or the pill, if scrolled) within 3 s. |
| FR-5 | **Decision page.** Edits, files, reviews requested, answered, withdrawn and reset, rule changes, finalize, replace and delete update in place; the actions available (Finalize, Edit, Replace) follow the new state. | 1 | Given the author's page open, when a reviewer approves and the rule is met, then within 3 s the progress updates and Finalize becomes enabled. |
| FR-6 | **Decisions list.** Proposals, decided and replaced groups, review progress and the "Waiting for my review" filter update. | 1 | Given two sessions on Decisions, when one finalizes a proposal, then the other shows it move from Proposals to Decided within 3 s. |
| FR-7 | **Home.** Needs you, Decided this week and each workspace's last seven days update. An item handled elsewhere leaves Needs you. | 1 | Given a reviewer's Home open in two tabs, when they approve from one, then the card leaves both within 3 s. |
| FR-8 | **Inbox and unread count.** New notifications appear and the sidebar count updates; reading or marking all read in one tab updates every tab. The 60-second polling is removed. | 1, 4 | Given a member's Inbox open, when a teammate mentions them, then the notification and count appear within 3 s; and no request to the feed runs on a timer. |
| FR-9 | **Workspace overview.** This week's figures, recent activity, latest discussions and decisions update. | 1 | Given two sessions on the overview, when one posts a reply, then recent activity shows it within 3 s. |
| FR-10 | **Members and workspace settings.** Members added, removed and role changes, ownership transfer, invites created, used and revoked, renames, address changes and storage use update. | 1 | Given an admin on Members, when someone joins by invite, then they appear with their role, and the invite's use count rises, within 3 s. |
| FR-11 | **Sidebar and switcher.** Workspaces added, renamed, deleted and left update the sidebar and switcher on every page. | 1 | Given a member with any page open, when they are added to a workspace, then it appears in their sidebar within 3 s. |
| FR-12 | **Saved and search.** Saved changes in one tab show in others. Results already shown on Search update their title, status and counts, and disappear if deleted; the order of results does not change while you look. | 1, 3 | Given Search showing a proposal, when it is finalized elsewhere, then its status label changes within 3 s and its position does not. |
| FR-13 | **Your own account across tabs and devices.** Profile name and photo (everywhere they show), preferences (theme, motion, density, start page), notification settings, sessions and the security log update. Signing out, or being signed out from another device, signs the tab out. | 1 | Given two tabs, when theme changes in one, then the other changes within 3 s; when a session is signed out, then its tab reaches sign-in within 3 s. |
| FR-14 | **No jumps.** Updates never change the scroll position of content above what you are reading, never move focus, never close an open menu or dialog, and never change text you are typing. | 3 | Given a reader halfway down a thread with a draft and the cursor in it, when 3 replies arrive above and 3 below, then the visible reply stays at the same position (±2 px), the draft and caret are unchanged, and focus is unchanged. |
| FR-15 | **New content pills.** When new items would appear outside the visible area of a thread or list, a pill states how many and from whom ("2 new replies"), and choosing it scrolls to the first. It clears once they are seen. | 3 | Given the reader scrolled up, when 2 replies arrive below, then a "2 new replies" pill shows; choosing it scrolls to the first; scrolling to them clears it. |
| FR-16 | **Gone or forbidden while open.** If what a page shows is deleted, or you lose access to it, the page says so in place (states below) instead of erroring, and keeps any unsent draft visible and copyable. | 3 | Given a member on a discussion, when they are removed from the workspace, then within 3 s the page shows the "no longer have access" state, the draft is still visible, and Send is disabled. |
| FR-17 | **Connection state.** A quiet note in the top bar shows Offline, Reconnecting… or Live updates paused when relevant, and nothing when live. | 3 | Given the network is cut, when 10 s pass, then "Offline" shows; when it returns, the note clears within 5 s. |
| FR-18 | **Catch-up.** After being offline, paused or hidden, a page shows everything that changed in the meantime within 3 s of being visible and connected, applying the no-jump rules. | 1, 3 | Given a hidden tab for 10 minutes while 5 replies are posted, when it is shown, then all 5 appear within 3 s. |
| FR-19 | **Quiet in the background.** A hidden tab makes no regular network requests for live updates. | 5 | Given a hidden tab, when 2 minutes pass, then the network log shows no requests from it (except at most one connection kept open, if the design uses one). |
| FR-20 | **Announcements.** New replies, new notifications and access changes are announced once through a polite live region, grouped when several arrive together; nothing is announced for your own changes. | 3 | Given a screen reader, when 3 replies arrive together, then one announcement says "3 new replies"; when you post a reply, then nothing is announced. |
| FR-21 | **The developer pattern.** A feature declares each change in one place (kind, workspace or user, item). Pages subscribe by the data they show. A shared test helper opens two sessions and asserts the second sees the change without a reload. The pull request checklist asks for it. | 4 | Given a new kind of change declared with the helper, when the two-session test runs, then it passes without changes to the live-update code itself. |

### Change inventory

Every change below must be covered (FR-1). Items marked † are not in the activity log today.

- **Workspace:** created, renamed or readdressed, deleted†, member added, role changed, removed, left, ownership transferred, invite created†, used†, revoked†, storage used†.
- **Discussions:** created, edited, deleted, followed or unfollowed† (counts), reactions†, files†.
- **Replies:** created, edited, deleted, pinned, unpinned, reactions†, files†.
- **Decisions:** proposed, edited (including files), finalized, replaced, deleted, review requested, answered, withdrawn, reset, rule changed.
- **Personal†:** notification created, read, all read; saved or unsaved; profile name, username or photo; preferences; notification settings; session started or signed out; security event.

## Non-functional requirements

| ID | Requirement | Measure |
|---|---|---|
| NFR-1 | **Freshness.** | In a two-session Playwright test against a production build, the 95th percentile from save to visible on the other session is ≤ 3 s over 20 changes. |
| NFR-2 | **Cost.** | $0 on the free tiers for a team of 5 people with Commons open 8 hours a day, making 200 changes a day in total. The TDD shows requests, function time, Redis commands and any third-party messages per day against each free allowance, with at least 2× headroom. |
| NFR-3 | **Server load.** | One change causes at most one refresh request per affected query per viewer; unaffected pages make none (FR-2). Repeated changes within 1 s to the same item are coalesced into one refresh. |
| NFR-4 | **Accessibility.** | WCAG 2.2 AA in light and dark; pills and connection notes pass the existing axe audit; announcements follow FR-20; no focus changes (FR-14). |
| NFR-5 | **Performance.** | The rules in `e2e/performance.spec.ts` still pass: no endless animation in the dashboard (the connection note does not pulse), at most four glass surfaces, total blocking time while receiving 20 changes in 10 s under 200 ms. |
| NFR-6 | **Reliability.** | Duplicated or out-of-order notices never show wrong data: the page always ends equal to a fresh load (checked by comparing to a reload in tests). If live updates fail, pages behave as today. |
| NFR-7 | **Security and privacy.** | A viewer receives notices only for workspaces they belong to and for their own user. Notices carry kinds and ids, never content; content is fetched through the existing membership-checked queries. A removed member receives nothing more for that workspace from the moment of removal (tested). |
| NFR-8 | **Test coverage and CI time.** | Every page in FR-3 to FR-13 has a two-session test; the full CI run grows by no more than 3 minutes. |

## Permissions

Who receives a change notice. Content is always fetched through existing queries, which apply the same checks.

| Change concerns | Owner | Admin | Member | The user themself | Signed out | Removed member |
|---|---|---|---|---|---|---|
| A workspace's discussions, replies, decisions, reviews, members, settings, storage use | Yes | Yes | Yes | n/a | No | No, from the moment of removal |
| A workspace's invite links | Yes | Yes | No (members cannot list invites today: `invite.service.ts` requires ADD_MEMBER) | n/a | No | No |
| A user's notifications, saved items, preferences, sessions, security log | No | No | No | Yes | No | n/a |
| A user's public profile (name, username, photo) | Yes, in shared workspaces | Yes, in shared workspaces | Yes, in shared workspaces | Yes | No | No |

Tenant scoping: a notice for one workspace never reaches a member of another workspace who is not also a member of the first.

## States and copy

| State | Where | Copy |
|---|---|---|
| Live | Top bar | Nothing shown. |
| Offline | Top bar, quiet text with an icon | "Offline. Changes will appear when you are back online." |
| Reconnecting | Top bar | "Reconnecting…" |
| Paused | Top bar | "Live updates paused. This page will catch up when they resume." |
| New replies | Bottom of the thread, pill | "1 new reply" / "3 new replies" (from one person: "2 new replies from Sam Adeyemi") |
| New discussions or decisions | Top of the list, pill | "2 new discussions" / "1 new decision" |
| Deleted while open | In place of the item | "This discussion was deleted." / "This decision was deleted." / "This reply was deleted." + "Back to Discussions" |
| Access removed | Over the workspace page | "You no longer have access to Platform." + "Go to Home" |
| Draft kept after loss of access | Under the composer | "You can copy your draft. It can't be sent here any more." |
| Signed out elsewhere | Sign-in page notice | "You were signed out on this device." |
| Announcement | Polite live region | "1 new reply from Sam Adeyemi" / "3 new replies" / "New notification from Lee Chen" |

## Out of scope

Carried from the PRD: presence and typing indicators, collaborative editing, offline editing, the public landing pages, push notifications to closed apps. Also decided here:

- Live reordering of search results (FR-12 updates in place only).
- Live updates of other people's security events (only your own).
- Showing *who* is viewing a page.

## Traceability

| PRD goal | Requirements |
|---|---|
| 1. Every signed-in page shows teammates' changes | FR-2 to FR-13, FR-18, NFR-1, NFR-8 |
| 2. Fast enough to feel live | NFR-1, FR-18 |
| 3. Never disrupts | FR-12, FR-14, FR-15, FR-16, FR-17, FR-20, NFR-4, NFR-5 |
| 4. One shared mechanism | FR-1, FR-2, FR-8, FR-21, NFR-3 |
| 5. Free to run | FR-19, NFR-2, NFR-3 |
| Constraints: security, reliability | NFR-6, NFR-7 |
