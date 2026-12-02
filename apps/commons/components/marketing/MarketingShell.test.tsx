import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ pathname: "/features" }));

vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("@/components/theme/PublicThemeControl", () => ({ PublicThemeControl: () => null }));

import { MarketingShell } from "./MarketingShell";

describe("MarketingShell", () => {
  beforeEach(() => { mocks.pathname = "/features"; });
  afterEach(cleanup);

  it("marks the current page and puts the liquid pill under it", () => {
    render(<MarketingShell><p>Body</p></MarketingShell>);
    const site = screen.getByRole("navigation", { name: "Site" });
    expect(within(site).getByRole("link", { name: "Product" }).getAttribute("aria-current")).toBe("page");
    expect(within(site).getByRole("link", { name: "Security" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByTestId("nav-pill")).toBeTruthy();
    expect(screen.getByText("Body").closest("main")?.className).toContain("mk-page-enter");
  });

  it("has no pill on Home, and lists every page in the footer", () => {
    mocks.pathname = "/";
    render(<MarketingShell><p>Body</p></MarketingShell>);
    expect(screen.queryByTestId("nav-pill")).toBeNull();
    const legal = screen.getByRole("navigation", { name: "Legal" });
    expect(within(legal).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/terms", "/privacy"]);
    expect(screen.getByRole("link", { name: "Skip to content" }).getAttribute("href")).toBe("#main-content");
  });

  it("opens and closes the phone menu", () => {
    render(<MarketingShell><p>Body</p></MarketingShell>);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    const menu = screen.getByRole("navigation", { name: "Site menu" });
    expect(within(menu).getByRole("link", { name: "Product" }).getAttribute("aria-current")).toBe("page");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("navigation", { name: "Site menu" })).toBeNull();
  });
});
