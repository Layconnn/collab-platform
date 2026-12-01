import { describe, expect, it } from "vitest";

import { affects, keyMatches } from "./rules";

// Live rules (live updates FR-2, NFR-3): a notice refreshes only the queries
// whose data it changes.
const key = (path: string, input?: Record<string, unknown>) => [path.split("."), { input, type: "query" }] as const;
const notice = (k: string, extra: Record<string, string> = {}) => ({ k, at: 1, w: "w1", ...extra }) as never;

describe("live rules", () => {
  it("refreshes the thread of the discussion that changed, not another one", () => {
    const test = affects(notice("comment.created", { d: "d1", c: "c1" }));
    expect(test(key("comment.listByDiscussion", { discussionId: "d1" }))).toBe(true);
    expect(test(key("comment.listByDiscussion", { discussionId: "d2" }))).toBe(false);
    expect(test(key("discussion.listByWorkspace", { workspaceId: "w1" }))).toBe(true);
    expect(test(key("discussion.listByWorkspace", { workspaceId: "w2" }))).toBe(false);
  });

  it("a reaction touches reactions only", () => {
    const test = affects(notice("comment.reacted", { d: "d1", c: "c1" }));
    expect(test(key("reaction.forDiscussion", { workspaceId: "w1", discussionId: "d1" }))).toBe(true);
    expect(test(key("decision.listByWorkspace", { workspaceId: "w1" }))).toBe(false);
    expect(test(key("comment.listByDiscussion", { discussionId: "d1" }))).toBe(false);
  });

  it("decisions refresh their record and their workspace's lists", () => {
    const test = affects(notice("decision.review", { x: "x1" }));
    expect(test(key("decision.getById", { workspaceId: "w1", decisionId: "x1" }))).toBe(true);
    expect(test(key("decision.getById", { workspaceId: "w1", decisionId: "x2" }))).toBe(false);
    expect(test(key("decisionReview.list", { workspaceId: "w1", decisionId: "x1" }))).toBe(true);
    expect(test(key("home.needsYou"))).toBe(true);
  });

  it("personal notices refresh personal data", () => {
    expect(affects(notice("notification.created", { u: "u1" }))(key("notification.listForUser", { take: 20 }))).toBe(true);
    expect(affects(notice("session.changed", { u: "u1" }))(key("security.sessions"))).toBe(true);
    expect(affects(notice("session.changed", { u: "u1" }))(key("notification.listForUser"))).toBe(false);
  });

  it("a teammate's new name refreshes everything on screen", () => {
    expect(affects(notice("profile.changed", { by: "u2" }))(key("comment.listByDiscussion", { discussionId: "d9" }))).toBe(true);
  });

  it("ignores keys that are not tRPC queries and narrows only on fields the query has", () => {
    expect(keyMatches(["custom"], { path: "home.pulse" }, notice("comment.created"))).toBe(false);
    expect(keyMatches(key("home.pulse", { days: 7 }), { path: "home.pulse", match: { workspaceId: "w" } }, notice("comment.created"))).toBe(true);
  });
});
