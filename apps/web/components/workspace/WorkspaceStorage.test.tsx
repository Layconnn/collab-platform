import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

const MB = 1024 * 1024;
const mocks = vi.hoisted(() => ({ data: null as unknown }));

vi.mock("@/lib/trpc/api-client", () => ({
  trpc: { attachment: { storageUsage: { useQuery: () => ({ data: mocks.data, error: null }) } } },
}));

import { WorkspaceStorage } from "./WorkspaceStorage";

const usage = (usedMb: number, largest: unknown[] = []) => ({
  usedBytes: usedMb * MB,
  limitBytes: 1024 * MB,
  kinds: [
    { kind: "images", label: "Images", bytes: usedMb * 0.5 * MB, count: 3 },
    { kind: "pdfs", label: "PDFs", bytes: usedMb * 0.5 * MB, count: 1 },
    { kind: "documents", label: "Documents and spreadsheets", bytes: 0, count: 0 },
    { kind: "other", label: "Other files", bytes: 0, count: 0 },
  ],
  largest,
});

describe("Workspace storage", () => {
  afterEach(cleanup);

  it("shows use against the limit, by kind, and the largest files with links", () => {
    mocks.data = usage(20, [
      { id: "a1", fileName: "deck.pdf", size: 9 * MB, contentType: "application/pdf", uploadedAt: new Date("2026-11-28T10:00:00Z"), uploader: "Maya", place: { kind: "discussion", title: "Launch plan", href: "/workspace/w1/discussions/d1" } },
      { id: "a2", fileName: "mock.png", size: 4 * MB, contentType: "image/png", uploadedAt: new Date("2026-11-28T10:00:00Z"), uploader: "Sam", place: { kind: "reply", title: "Launch plan", href: "/workspace/w1/discussions/d1#comment-c1" } },
    ]);
    render(<WorkspaceStorage workspaceId="w1" />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("20.0 MB of 1 GB used: Images 10.0 MB, PDFs 10.0 MB");
    const kinds = within(screen.getByRole("list", { name: "Storage by kind of file" })).getAllByRole("listitem");
    expect(kinds.map((row) => row.textContent)).toEqual(["Images10.0 MB · 3 files", "PDFs10.0 MB · 1 file", "Documents and spreadsheets0 B · 0 files", "Other files0 B · 0 files"]);
    const files = within(screen.getByRole("list", { name: "Largest files" })).getAllByRole("listitem");
    expect(files[0]!.textContent).toContain("deck.pdf9.0 MB");
    expect(within(files[1]!).getByRole("link", { name: "Launch plan" }).getAttribute("href")).toBe("/workspace/w1/discussions/d1#comment-c1");
    expect(files[1]!.textContent).toContain("Reply in Launch plan · Sam");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("warns above 80% and says when there are no files", () => {
    mocks.data = usage(900);
    render(<WorkspaceStorage workspaceId="w1" />);
    expect(screen.getByRole("status").textContent).toContain("124.0 MB left.");
    expect(screen.getByText(/No files yet/)).toBeTruthy();
  });
});
