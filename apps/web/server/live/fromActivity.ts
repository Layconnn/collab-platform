import type { LiveKind } from "@repo/validators/live";

import type { ActivityKind } from "../../app/generated/prisma/client";
import type { LiveNoticeInput } from "./publish";

// Every change written to the activity log also becomes a live notice (live
// updates TDD). Changes the log does not record emit their own.
const KIND: Record<ActivityKind, LiveKind> = {
  WORKSPACE_CREATED: "workspace.created",
  WORKSPACE_UPDATED: "workspace.updated",
  MEMBER_ADDED: "membership.added",
  MEMBER_ROLE_CHANGED: "membership.role",
  MEMBER_REMOVED: "membership.removed",
  OWNERSHIP_TRANSFERRED: "membership.owner",
  DISCUSSION_CREATED: "discussion.created",
  DISCUSSION_UPDATED: "discussion.updated",
  DISCUSSION_DELETED: "discussion.deleted",
  COMMENT_CREATED: "comment.created",
  COMMENT_UPDATED: "comment.updated",
  COMMENT_DELETED: "comment.deleted",
  COMMENT_PINNED: "comment.pinned",
  COMMENT_UNPINNED: "comment.pinned",
  DECISION_PROPOSED: "decision.proposed",
  DECISION_EDITED: "decision.edited",
  DECISION_FINALIZED: "decision.finalized",
  DECISION_SUPERSEDED: "decision.replaced",
  DECISION_DELETED: "decision.deleted",
  DECISION_REVIEW_REQUESTED: "decision.review",
  DECISION_REVIEW_RESPONDED: "decision.review",
  DECISION_REVIEW_WITHDRAWN: "decision.review",
  DECISION_REVIEWS_RESET: "decision.review",
  DECISION_REVIEW_RULE_CHANGED: "decision.review",
};

export function noticeFromActivity(input: {
  workspaceId: string;
  actorUserId: string;
  kind: ActivityKind;
  subjectType: string;
  subjectId: string;
  summary?: Record<string, unknown>;
}): LiveNoticeInput {
  const notice: LiveNoticeInput = { k: KIND[input.kind], w: input.workspaceId, by: input.actorUserId };
  const discussionId = typeof input.summary?.discussionId === "string" ? input.summary.discussionId : undefined;
  switch (input.subjectType) {
    case "MEMBER": return { ...notice, u: input.subjectId };
    case "WORKSPACE": return input.kind === "WORKSPACE_CREATED" ? { ...notice, u: input.actorUserId } : notice;
    case "DISCUSSION": return { ...notice, d: input.subjectId };
    case "COMMENT": return { ...notice, c: input.subjectId, ...(discussionId ? { d: discussionId } : {}) };
    case "DECISION": return { ...notice, x: input.subjectId };
    default: return notice;
  }
}
