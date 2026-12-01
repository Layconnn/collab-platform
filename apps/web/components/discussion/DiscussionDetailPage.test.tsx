import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChakraProvider } from "@chakra-ui/react";
import { uiSystem } from "@/lib/ui-system";

const mocks = vi.hoisted(() => ({
  userId: "user-2" as string | null,
  role: "MEMBER" as "MEMBER" | "ADMIN" | "OWNER" | null,
  discussionError: null as null | { data: { code: string } },
  commentError: null as null | { data: { code: string } },
  commentEnabled: false,
  loading: false,
  discussionData: {
    id: "c000000000000000000000001",
    workspaceId: "c000000000000000000000002",
    title: "How should first-time setup work?",
    body: "A long-running question.\n@maya can review the setup path.",
    author: { id: "user-1", name: null as string | null, username: "maya" },
    attachments: [] as Array<{ id: string; fileName: string; contentType: string; size: number }>,
    createdAt: new Date("2026-10-01T10:00:00.000Z"),
    updatedAt: new Date("2026-10-01T10:00:00.000Z"),
  },
  update: vi.fn(),
  remove: vi.fn(),
  replace: vi.fn(),
  refetchDiscussion: vi.fn(),
}));

// File uploads are covered in components/files; here they are switched off.
vi.mock("@/hooks/useAttachments", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks/useAttachments")>()),
  useAttachmentConfig: () => ({ data: { enabled: false } }),
  useUploader: () => ({ items: [], notice: null, add: () => {}, remove: () => {}, retry: () => {}, reset: () => {}, attachmentIds: [], uploading: false, failed: false }),
}));
vi.mock("@/components/common/SaveButton", () => ({ SaveButton: () => null }));
vi.mock("@/components/discussion/FollowControl", () => ({ FollowControl: () => null }));
const pinMocks = vi.hoisted(() => ({ canPin: false, items: [] as Array<{ commentId: string; excerpt: string; author: string; pinnedBy: string | null }>, mutate: vi.fn() }));
vi.mock("@/hooks/usePins", () => ({
  usePinnedReplies: () => ({ data: { canPin: pinMocks.canPin, max: 3, items: pinMocks.items } }),
  useSetPin: () => ({ mutate: pinMocks.mutate, isPending: false }),
}));
vi.mock("@/hooks/useReactions", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useDiscussionReactions: () => ({ data: { discussion: [], comments: {} } }),
  useSetReaction: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "c000000000000000000000002", discussionId: "c000000000000000000000001" }),
  useRouter: () => ({ replace: mocks.replace }),
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.userId ? { id: mocks.userId } : null }) }));
vi.mock("@/hooks/useWorkspace", () => ({
  useWorkspaceDetail: () => ({ data: { name: "Open Atlas", viewerRole: mocks.role }, error: null }),
}));
vi.mock("@/hooks/useDiscussion", () => ({
  useDiscussionContext: () => ({ data: { replies: 3, people: [], morePeople: 0, decisions: [] }, error: null }),
  useDiscussionDetail: () => ({ data: mocks.loading || mocks.discussionError?.data.code === "INTERNAL_SERVER_ERROR" ? null : mocks.discussionData, isLoading: mocks.loading, isFetching: false, error: mocks.discussionError, refetch: mocks.refetchDiscussion }),
  useDiscussionActions: () => ({
    update: { mutateAsync: mocks.update, isPending: false, error: null, reset: vi.fn() },
    remove: { mutateAsync: mocks.remove, isPending: false, error: null },
  }),
}));
vi.mock("@/hooks/useComment", () => ({
  useCommentList: (_discussionId: string, _parentId: string | undefined, enabled: boolean) => {
    mocks.commentEnabled = enabled;
    return { data: { pages: [{ items: [] }] }, error: mocks.commentError, isLoading: false };
  },
}));
vi.mock("@/components/comment/CommentList", () => ({ CommentList: ({ onAccessDenied }: { onAccessDenied: () => void }) => <div>Comment region<button type="button" onClick={onAccessDenied}>Simulate nested access denial</button></div> }));
vi.mock("@/components/comment/CreateCommentForm", () => ({ CreateCommentForm: () => <div>Comment composer</div> }));
vi.mock("@/components/decision/CreateDecisionForm", () => ({ CreateDecisionForm: () => <div>Decision proposal form</div> }));

import DiscussionDetailPage from "@/app/(workspace)/workspace/[workspaceId]/discussions/[discussionId]/page";
import { TopBarSlotProvider } from "@/components/shell/TopBarActions";

// The page puts its actions in the shell's top bar; give it one.
function view() {
  const slot = document.getElementById("top-bar") ?? Object.assign(document.body.appendChild(document.createElement("div")), { id: "top-bar" });
  return <ChakraProvider value={uiSystem}><TopBarSlotProvider slot={slot}><DiscussionDetailPage /></TopBarSlotProvider></ChakraProvider>;
}

describe("Discussion detail page", () => {
  beforeEach(() => {
    vi.stubGlobal("CSS", { escape: (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "\\$&") });
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    mocks.userId = "user-2";
    mocks.role = "MEMBER";
    mocks.discussionError = null;
    mocks.commentError = null;
    mocks.loading = false;
    mocks.discussionData.workspaceId = "c000000000000000000000002";
    mocks.discussionData.author.name = null;
    mocks.update.mockReset();
    mocks.remove.mockReset();
    mocks.replace.mockReset();
    mocks.refetchDiscussion.mockReset();
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("renders plain-text context, mentions, dates, and the author username", () => {
    const { container } = render(view());
    expect(screen.getByRole("heading", { level: 1, name: "How should first-time setup work?" })).toBeTruthy();
    expect(screen.getByText("maya")).toBeTruthy();
    expect(screen.getByText("@maya")).toBeTruthy();
    expect(container.textContent).toContain("A long-running question.\n@maya can review the setup path.");
    expect(screen.getByText("Comment region")).toBeTruthy();
    // The shell's breadcrumb leads back; the header carries the facts.
    expect(container.textContent).toContain("Discussion · opened");
    expect(screen.getByText("3 replies")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Conversation · 3 replies" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Add your perspective" }).className).toContain("glass-float");
    expect(screen.queryByRole("navigation", { name: "Discussion location" })).toBeNull();
  });

  it("does not show cached discussion content after comment access is denied", () => {
    mocks.commentError = { data: { code: "FORBIDDEN" } };
    render(view());
    expect(screen.getByText("Discussion access restricted")).toBeTruthy();
    expect(screen.queryByText("How should first-time setup work?")).toBeNull();
  });

  it("hides the discussion when a nested comment branch loses access", async () => {
    const user = userEvent.setup();
    render(view());
    await user.click(screen.getByRole("button", { name: "Simulate nested access denial" }));
    // Lost while open (live updates FR-16): said in place, nothing cached shown.
    expect(screen.getByRole("alert").textContent).toMatch(/You no longer have access to/);
    expect(screen.queryByText("How should first-time setup work?")).toBeNull();
    expect(screen.queryByText(/How should first-time setup work\?/)).toBeNull();
  });

  it("shows a shaped loading state and a safe unavailable state", () => {
    mocks.loading = true;
    const { rerender } = render(view());
    expect(screen.getByRole("status", { name: "Loading discussion" })).toBeTruthy();
    mocks.loading = false;
    mocks.discussionError = { data: { code: "NOT_FOUND" } };
    rerender(view());
    expect(screen.getByText("Discussion unavailable")).toBeTruthy();
  });

  it("offers retry on transient detail failure without showing cached discussion content", async () => {
    mocks.discussionError = { data: { code: "INTERNAL_SERVER_ERROR" } };
    render(view());
    expect(screen.getByText("Could not load discussion")).toBeTruthy();
    expect(screen.queryByText("How should first-time setup work?")).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    expect(mocks.refetchDiscussion).toHaveBeenCalledTimes(1);
  });

  it("does not render a discussion under the wrong workspace URL", () => {
    mocks.discussionData.workspaceId = "c000000000000000000000099";
    render(view());
    expect(screen.getByText("Discussion unavailable")).toBeTruthy();
    expect(screen.queryByText("How should first-time setup work?")).toBeNull();
    expect(mocks.commentEnabled).toBe(false);
  });

  it.each([
    ["author", "user-1", "MEMBER"],
    ["owner", "user-3", "OWNER"],
    ["admin", "user-4", "ADMIN"],
  ] as const)("allows the %s to access real discussion actions", async (_label, userId, role) => {
    const user = userEvent.setup();
    mocks.userId = userId;
    mocks.role = role;
    render(view());
    await user.click(screen.getByRole("button", { name: "Discussion actions" }));
    expect(await screen.findByRole("menuitem", { name: "Edit discussion" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Delete discussion" })).toBeTruthy();
  });

  it("hides management actions from an ordinary non-author member", () => {
    render(view());
    expect(screen.queryByRole("button", { name: "Discussion actions" })).toBeNull();
  });

  it("confirms deletion before leaving the discussion", async () => {
    const user = userEvent.setup();
    mocks.userId = "user-1";
    mocks.remove.mockResolvedValue({ success: true });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(view());
    await user.click(screen.getByRole("button", { name: "Discussion actions" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete discussion" }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith({ discussionId: "c000000000000000000000001" }));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/workspace/c000000000000000000000002/discussions"));
    confirm.mockRestore();
  });
});
