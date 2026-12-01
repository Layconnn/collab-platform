import { z } from "zod";

// Live updates (live updates TDD, "Notices"). A notice says what changed and
// where, never the content: tabs refetch through the usual checked queries.
export const LIVE_KINDS = [
  "workspace.created",
  "workspace.updated",
  "workspace.deleted",
  "membership.added",
  "membership.role",
  "membership.removed",
  "membership.owner",
  "invite.changed",
  "discussion.created",
  "discussion.updated",
  "discussion.deleted",
  "discussion.followed",
  "discussion.reacted",
  "comment.created",
  "comment.updated",
  "comment.deleted",
  "comment.pinned",
  "comment.reacted",
  "decision.proposed",
  "decision.edited",
  "decision.finalized",
  "decision.replaced",
  "decision.deleted",
  "decision.review",
  "notification.created",
  "notification.read",
  "saved.changed",
  "home.dismissed",
  "profile.changed",
  "preferences.changed",
  "session.changed",
] as const;

export type LiveKind = (typeof LIVE_KINDS)[number];

const id = z.string().min(1).max(64);

export const liveNoticeSchema = z.object({
  k: z.enum(LIVE_KINDS),
  // Workspace the change belongs to: published on ws:<w>.
  w: id.optional(),
  // User the change concerns: published on user:<u>.
  u: id.optional(),
  d: id.optional(),
  c: id.optional(),
  x: id.optional(),
  // The member who made the change, so their own tabs skip announcing it.
  by: id.optional(),
  // Server time in milliseconds, for measuring freshness only.
  at: z.number().int().nonnegative(),
}).strict().refine((notice) => Boolean(notice.w || notice.u), { message: "A notice needs a workspace or a user." });

export type LiveNotice = z.infer<typeof liveNoticeSchema>;

export const workspaceChannel = (workspaceId: string) => `ws:${workspaceId}`;
export const userChannel = (userId: string) => `user:${userId}`;

// The channels one notice is published on.
export function channelsFor(notice: Pick<LiveNotice, "w" | "u">): string[] {
  return [notice.w ? workspaceChannel(notice.w) : null, notice.u ? userChannel(notice.u) : null].filter((channel): channel is string => channel !== null);
}
