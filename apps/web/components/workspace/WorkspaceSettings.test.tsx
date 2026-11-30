import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  workspace: { id: "w1", name: "Platfrom", slug: "platfrom", ownerId: "u1", createdAt: new Date("2026-11-20T10:00:00Z"), updatedAt: new Date(), viewerRole: "ADMIN" as "OWNER" | "ADMIN" | "MEMBER" },
  update: vi.fn(),
  error: null as null | { data: { code: string } },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/hooks/useWorkspace", () => ({
  useWorkspaceDetail: () => ({ data: mocks.workspace, error: null }),
  useUpdateWorkspace: () => ({ mutate: mocks.update, isPending: false, error: mocks.error }),
  useDeleteWorkspace: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null }),
}));

import { WorkspaceSettings } from "./WorkspaceSettings";

describe("Workspace settings", () => {
  beforeEach(() => { mocks.update.mockReset(); mocks.error = null; mocks.workspace.viewerRole = "ADMIN"; });
  afterEach(cleanup);

  it("lets an admin rename the workspace and change its address", () => {
    render(<WorkspaceSettings workspaceId="w1" />);
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
    const save = screen.getByRole("button", { name: "Save changes" });
    expect(save.hasAttribute("disabled")).toBe(true);

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Platform" } });
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "Platform" } });
    fireEvent.click(save);
    expect(mocks.update).toHaveBeenCalledWith({ workspaceId: "w1", name: "Platform", slug: "platform" }, expect.any(Object));
    act(() => mocks.update.mock.calls[0]![1].onSuccess({ id: "w1", name: "Platform", slug: "platform" }));
    expect(screen.getByRole("status").textContent).toContain("Everyone in the workspace sees the change.");
  });

  it("checks the address before sending, and explains a taken one", () => {
    render(<WorkspaceSettings workspaceId="w1" />);
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "no spaces!" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByRole("alert").textContent).toBe("Use 3 to 60 lowercase letters, numbers or hyphens for the address.");
    expect(mocks.update).not.toHaveBeenCalled();
    cleanup();

    mocks.error = { data: { code: "CONFLICT" } };
    render(<WorkspaceSettings workspaceId="w1" />);
    expect(screen.getByRole("alert").textContent).toBe("Another workspace uses that address. Try a different one.");
  });

  it("shows members the details read-only", () => {
    mocks.workspace.viewerRole = "MEMBER";
    render(<WorkspaceSettings workspaceId="w1" />);
    expect((screen.getByLabelText("Name") as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText("Address") as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    expect(screen.getByText("Only admins and the owner can change the name and address.")).toBeTruthy();
    expect(screen.getByText("Member")).toBeTruthy();
  });

  it("shows the danger zone to the owner only", () => {
    render(<WorkspaceSettings workspaceId="w1" />);
    expect(screen.queryByRole("heading", { name: "Danger zone" })).toBeNull();
    cleanup();
    mocks.workspace.viewerRole = "OWNER";
    render(<WorkspaceSettings workspaceId="w1" />);
    expect(screen.getByRole("heading", { name: "Danger zone" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete workspace…" })).toBeTruthy();
  });
});
