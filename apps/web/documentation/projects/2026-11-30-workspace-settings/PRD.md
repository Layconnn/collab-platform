# PRD: Workspace settings

Status: proposed 2026-11-30 · Horizon 1 · Issue #228

## Problem

A workspace has no settings. Once created, its name and address cannot be changed from the app, nobody can see how much of its file storage is used, and an owner cannot delete it. The server has supported renaming (`workspace.update`) and deleting (`workspace.remove`) since the first release; there is no page for either.

Evidence:

- **Name and address.** A typo in a workspace name stays forever unless someone calls the API.
- **Storage.** Each workspace may store 1 GB of files (file uploads PRD, FR-4). That PRD says "usage per workspace is shown on its settings page so we notice early", because the free R2 plan holds 10 GB in total. There is no such page, so the first sign of a full workspace is a failed upload.
- **Deleting.** A test workspace cannot be removed. And when it is removed through the API, only the owner's cached workspace list is refreshed: other members keep seeing it until their cache expires.
- **Comparison.** Slack, Notion and Linear all have a workspace settings page with general details, usage, and a danger zone to delete.

## Goals

1. Each workspace has a Settings page in its sidebar, readable by every member.
2. Admins and the owner can rename the workspace and change its address.
3. Everyone can see how much of the 1 GB is used, by kind of file, and which files are largest.
4. The owner can delete the workspace, after typing its name, and it disappears for every member at once.

## Non-goals

- Raising the 1 GB limit, paid storage or per-plan limits (Horizon 7).
- Workspace icons and colours (after the logo, which is on hold).
- Default notification levels for new members, integrations and retention (later horizons).
- Deleting individual files from the settings page (a file goes with its post; editing the post removes it).

## Users and flows

**Flow 1: rename.** Maya, an admin of "Platfrom", opens the workspace's Settings, fixes the name to "Platform" and saves. The sidebar, switcher and Home show the new name; the activity feed records "Maya renamed the workspace to Platform".

**Flow 2: address.** Maya changes the address from `platfrom` to `platform`. Commons checks the address is free; the change is refused if another workspace uses it.

**Flow 3: storage.** Sam, a member, opens Settings and sees "312 MB of 1 GB used", a bar split into images, PDFs, documents and other files, and the ten largest files with who uploaded them, linked to the discussion, reply or decision they belong to.

**Flow 4: delete.** Kofi, the owner of a test workspace, opens Settings → Delete workspace, types its name and confirms. The workspace, its discussions, decisions and files are removed (files leave storage through the daily clean-up), and it vanishes from every member's sidebar on their next request.

## Requirements

| ID | Requirement |
| --- | --- |
| FR-1 | Each workspace has a Settings page at `/workspace/<id>/settings`, linked from the workspace sidebar. Every member can open it. |
| FR-2 | Admins and the owner can change the name (2 to 120 characters) and the address (the existing slug rules); members see both read-only. A taken address is refused with a clear message. The change is recorded in the activity feed. |
| FR-3 | The page shows storage used out of 1 GB, by kind of file (images, PDFs, documents and spreadsheets, other), counting attached files and uploads still in progress, as the upload limit does. |
| FR-4 | The page lists the ten largest attached files: name, size, who uploaded it, when, and a link to the discussion, reply or decision it is attached to. |
| FR-5 | Above 80% used, the page and the upload error say how much is left and that removing files from posts frees space. |
| FR-6 | The owner can delete the workspace after typing its exact name. Admins and members do not see the option. |
| FR-7 | Deleting removes the workspace for every member immediately: their cached workspace lists and Home are refreshed, and a default or last workspace pointing at it is cleared. Its files are queued for removal from storage. |
| NFR-1 | The page follows the design system and passes the WCAG 2.2 AA audit in light and dark; it lands on the canvas in desktop, tablet and phone, light and dark. |
| NFR-2 | Usage is computed with one grouped query on indexed columns; the page loads within the usual budget for a workspace with thousands of files. |

## Subdomains affected

- **Workspaces and Membership:** the Settings page, rename and address, delete.
- **Files:** storage usage and largest files.
- **Platform:** the workspace sidebar gains a Settings item.

## Data and permissions

No schema change. Usage is `SUM(size)` grouped by content type over the workspace's attachments (pending and attached), the same set the upload limit counts. Renaming uses `UPDATE_WORKSPACE` (owner and admins); deleting uses the owner-only action already required by `workspace.remove`. Every query is scoped to the workspace and checked for membership.

## Budget

No new services. Storage usage reads the database only.

## Risks and open questions

- **Accidental deletion.** Typing the name is the guard; there is no undo in this project. A 30-day soft delete like account closing could come later.
- **Address changes break links.** Commons links use the workspace id, not the address, so changing the address breaks nothing today.

## Delivery plan

| PR | Title | Covers |
| --- | --- | --- |
| 1 (#228) | `Commons: Workspaces and Membership: PRD for workspace settings` | this document |
| 2 (#229) | `Commons: Workspaces and Membership: workspace settings page with name and address` | FR-1, FR-2 |
| 3 (#230) | `Commons: Files: show storage use per workspace` | FR-3 to FR-5 |
| 4 (#231) | `Commons: Workspaces and Membership: delete a workspace` | FR-6, FR-7 |
