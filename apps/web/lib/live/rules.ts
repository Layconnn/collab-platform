import type { LiveKind, LiveNotice } from "@repo/validators/live";

// From a change notice to the cached queries it affects (live updates TDD,
// "Rules"; FR-2). A target names a tRPC procedure and, optionally, the input
// fields that must match the notice, so only the data the change alters is
// refreshed. Only queries that are on screen refetch; the rest are marked
// stale and refetch when next shown.
export type LiveTarget = {
  path: string;
  // Query input field -> notice field it must equal.
  match?: Partial<Record<string, "w" | "d" | "c" | "x" | "u">>;
};

// Everything: for rare changes that show in many places (a teammate's name).
export const EVERYTHING = "*";

const ws = { workspaceId: "w" } as const;
const disc = { discussionId: "d" } as const;
const dec = { decisionId: "x" } as const;

const pulse: LiveTarget[] = [
  { path: "home.pulse" },
  { path: "activity.listByWorkspace", match: ws },
];

const discussionThread: LiveTarget[] = [
  { path: "comment.listByDiscussion", match: disc },
  { path: "discussion.getById", match: disc },
  { path: "discussion.context", match: disc },
  { path: "discussion.listByWorkspace", match: ws },
  { path: "home.needsYou" },
  { path: "search.query" },
  ...pulse,
];

const decision: LiveTarget[] = [
  { path: "decision.getById", match: dec },
  { path: "decisionReview.list", match: dec },
  { path: "decision.revisions", match: dec },
  { path: "decision.replacementHistory", match: dec },
  { path: "decision.replacementCandidates", match: ws },
  { path: "decision.listByWorkspace", match: ws },
  { path: "discussion.context" },
  { path: "discussion.listByWorkspace", match: ws },
  { path: "home.needsYou" },
  { path: "home.recentDecisions" },
  { path: "search.query" },
  { path: "saved.list" },
  ...pulse,
];

const membership: LiveTarget[] = [
  { path: "workspace.listMembers", match: ws },
  { path: "workspace.getById", match: ws },
  { path: "workspace.listForUser" },
  { path: "workspace.searchMentionMembers", match: ws },
  ...pulse,
];

const workspace: LiveTarget[] = [
  { path: "workspace.listForUser" },
  { path: "workspace.getById", match: ws },
  { path: "home.needsYou" },
  { path: "home.recentDecisions" },
  { path: "preferences.get" },
  ...pulse,
];

export const LIVE_RULES: Record<LiveKind, LiveTarget[] | typeof EVERYTHING> = {
  "workspace.created": workspace,
  "workspace.updated": workspace,
  "workspace.deleted": workspace,
  "membership.added": membership,
  "membership.role": membership,
  "membership.removed": membership,
  "membership.owner": membership,
  "invite.changed": [{ path: "invite.list", match: ws }],
  "discussion.created": [...discussionThread, { path: "saved.list" }, { path: "attachment.storageUsage", match: ws }],
  "discussion.updated": [...discussionThread, { path: "discussion.history", match: disc }, { path: "saved.list" }, { path: "attachment.storageUsage", match: ws }],
  "discussion.deleted": [...discussionThread, { path: "saved.list" }, { path: "attachment.storageUsage", match: ws }],
  "discussion.followed": [{ path: "follow.get", match: disc }, { path: "discussion.context", match: disc }],
  "discussion.reacted": [{ path: "reaction.forDiscussion", match: disc }],
  "comment.created": [...discussionThread, { path: "attachment.storageUsage", match: ws }],
  "comment.updated": [...discussionThread, { path: "comment.history" }, { path: "pin.list", match: disc }, { path: "attachment.storageUsage", match: ws }],
  "comment.deleted": [...discussionThread, { path: "pin.list", match: disc }, { path: "saved.list" }, { path: "attachment.storageUsage", match: ws }],
  "comment.pinned": [{ path: "pin.list", match: disc }, { path: "comment.listByDiscussion", match: disc }, ...pulse],
  "comment.reacted": [{ path: "reaction.forDiscussion", match: disc }],
  "decision.proposed": decision,
  "decision.edited": [...decision, { path: "attachment.storageUsage", match: ws }],
  "decision.finalized": decision,
  "decision.replaced": decision,
  "decision.deleted": [...decision, { path: "attachment.storageUsage", match: ws }],
  "decision.review": decision,
  "notification.created": [{ path: "notification.listForUser" }, { path: "home.needsYou" }],
  "notification.read": [{ path: "notification.listForUser" }, { path: "home.needsYou" }],
  "saved.changed": [{ path: "saved.list" }, { path: "saved.idsInWorkspace" }],
  "home.dismissed": [{ path: "home.needsYou" }, { path: "notification.listForUser" }],
  "profile.changed": EVERYTHING,
  "preferences.changed": [{ path: "preferences.get" }, { path: "preferences.notificationLevels" }, { path: "digest.preferences" }, { path: "digest.preview" }],
  "session.changed": [{ path: "security.sessions" }, { path: "security.log" }, { path: "security.twoStep" }, { path: "security.emailChange" }, { path: "auth.me" }],
};

type QueryKeyLike = readonly unknown[];

// Whether a tRPC query key ([["router","proc"], { input, type }]) is affected.
export function keyMatches(key: QueryKeyLike, target: LiveTarget, notice: LiveNotice): boolean {
  const path = Array.isArray(key[0]) ? (key[0] as string[]).join(".") : null;
  if (path !== target.path) return false;
  if (!target.match) return true;
  const input = (key[1] as { input?: Record<string, unknown> } | undefined)?.input ?? {};
  return Object.entries(target.match).every(([field, from]) => {
    const expected = from ? notice[from] : undefined;
    // A notice without the id cannot narrow: refresh every query on that path.
    return expected === undefined || input[field] === undefined || input[field] === expected;
  });
}

export function affects(notice: LiveNotice) {
  const rule = LIVE_RULES[notice.k];
  return (key: QueryKeyLike) => rule === EVERYTHING || rule.some((target) => keyMatches(key, target, notice));
}
