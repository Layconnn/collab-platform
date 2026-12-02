import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ remove: vi.fn(), reset: vi.fn(), replace: vi.fn(), error: null as null | { data: { code: string } } }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("@/hooks/useWorkspace", () => ({
  useDeleteWorkspace: () => ({ mutate: mocks.remove, reset: mocks.reset, isPending: false, error: mocks.error }),
}));

import { DeleteWorkspace } from "./DeleteWorkspace";

describe("Delete workspace", () => {
  beforeEach(() => { mocks.remove.mockReset(); mocks.replace.mockReset(); mocks.error = null; });
  afterEach(cleanup);

  it("deletes only after the exact name is typed, then goes Home", () => {
    render(<DeleteWorkspace workspaceId="w1" name="Platform" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete workspace…" }));
    const confirm = screen.getByRole("button", { name: "Delete workspace" });
    expect(confirm.hasAttribute("disabled")).toBe(true);
    fireEvent.change(screen.getByLabelText("Type Platform to confirm"), { target: { value: "platform" } });
    expect(confirm.hasAttribute("disabled")).toBe(true);
    fireEvent.change(screen.getByLabelText("Type Platform to confirm"), { target: { value: "Platform" } });
    fireEvent.click(confirm);
    expect(mocks.remove).toHaveBeenCalledWith({ workspaceId: "w1", confirmName: "Platform" }, expect.any(Object));
    act(() => mocks.remove.mock.calls[0]![1].onSuccess());
    expect(mocks.replace).toHaveBeenCalledWith("/workspace");
  });

  it("cancels, and explains a refusal", () => {
    render(<DeleteWorkspace workspaceId="w1" name="Platform" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete workspace…" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Type Platform to confirm")).toBeNull();
    cleanup();

    mocks.error = { data: { code: "FORBIDDEN" } };
    render(<DeleteWorkspace workspaceId="w1" name="Platform" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete workspace…" }));
    expect(screen.getByRole("alert").textContent).toBe("Only the owner can delete this workspace.");
  });
});
