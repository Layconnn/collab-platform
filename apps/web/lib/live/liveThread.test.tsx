import { cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { announcementFor } from "@/components/live/LiveProvider";
import { KeptDraft } from "@/components/live/KeptDraft";
import { clearDraft, draftKey, readDraft, writeDraft } from "./drafts";
import { newRepliesLabel, useStableOrder } from "./useLiveThread";

vi.mock("@/lib/trpc/api-client", () => ({ trpc: {} }));

// Live updates on a discussion (FR-15, FR-16, FR-20).
describe("new reply pill and announcements", () => {
  it("names one person, or counts several", () => {
    expect(newRepliesLabel([{ id: "a", from: "Sam Adeyemi", own: false }])).toBe("1 new reply from Sam Adeyemi");
    expect(newRepliesLabel([{ id: "a", from: "Sam", own: false }, { id: "b", from: "Sam", own: false }])).toBe("2 new replies from Sam");
    expect(newRepliesLabel([{ id: "a", from: "Sam", own: false }, { id: "b", from: "Lee", own: false }])).toBe("2 new replies");
  });

  it("groups what arrived together into one sentence per kind", () => {
    expect(announcementFor([{ group: "reply", from: "Sam" }])).toBe("1 new reply from Sam.");
    expect(announcementFor([{ group: "reply", from: "Sam" }, { group: "reply", from: "Lee" }, { group: "reply", from: "Sam" }])).toBe("3 new replies.");
    expect(announcementFor([{ group: "notification", from: "" }])).toBe("New notification.");
    expect(announcementFor([{ group: "notification", from: "" }, { group: "notification", from: "" }, { group: "reply", from: "Lee" }])).toBe("1 new reply from Lee. 2 new notifications.");
  });
});

describe("drafts", () => {
  afterEach(() => { cleanup(); sessionStorage.clear(); });

  it("keeps a draft per discussion and reply, and forgets empty ones", () => {
    const root = draftKey("d1");
    const nested = draftKey("d1", "c1");
    expect(root).not.toBe(nested);
    writeDraft(root, "Half a thought");
    expect(readDraft(root)).toBe("Half a thought");
    writeDraft(root, "   ");
    expect(readDraft(root)).toBe("");
    writeDraft(nested, "Reply");
    clearDraft(nested);
    expect(readDraft(nested)).toBe("");
  });

  it("works without storage", () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(readDraft(draftKey("d1"))).toBe("");
    getItem.mockRestore();
  });

  it("shows a kept draft to copy, and nothing when there is none", async () => {
    const { container } = render(<KeptDraft storageKey={draftKey("none")} />);
    expect(container.textContent).toBe("");
    cleanup();
    writeDraft(draftKey("d2"), "My unsent reply");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<KeptDraft storageKey={draftKey("d2")} />);
    expect((screen.getByRole("textbox", { name: "Your unsent reply" }) as HTMLTextAreaElement).value).toBe("My unsent reply");
    fireEvent.click(screen.getByRole("button", { name: "Copy draft" }));
    await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("Copied."));
    expect(writeText).toHaveBeenCalledWith("My unsent reply");
  });
});

describe("stable order for live results (FR-12)", () => {
  it("keeps the first order, updates in place, drops deleted, appends new, and resets for a new search", () => {
    const key = (item: { id: string; label: string }) => item.id;
    const { result, rerender } = renderHook(({ items, reset }) => useStableOrder(items, key, reset), {
      initialProps: { items: [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }], reset: "queue" },
    });
    expect(result.current.map((item) => item.id)).toEqual(["a", "b", "c"]);
    rerender({ items: [{ id: "c", label: "C decided" }, { id: "a", label: "A" }, { id: "d", label: "D" }], reset: "queue" });
    expect(result.current.map((item) => `${item.id}:${item.label}`)).toEqual(["a:A", "c:C decided", "d:D"]);
    rerender({ items: [{ id: "d", label: "D" }, { id: "a", label: "A" }], reset: "retries" });
    expect(result.current.map((item) => item.id)).toEqual(["d", "a"]);
  });
});
