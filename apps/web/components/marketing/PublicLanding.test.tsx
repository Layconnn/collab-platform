import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Home from "@/app/(marketing)/page";

// The landing pages planned in the landing pages PRD; Home links only to these.
const LANDING_PATHS = new Set(["/", "/login", "/register", "/features", "/decisions", "/security", "/changelog", "/roadmap", "/about", "/terms", "/privacy"]);

describe("Home", () => {
  afterEach(cleanup);

  it("leads with one heading and a way to start", () => {
    render(<Home />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Where your team’s reasoning lives." })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Get started free" }).getAttribute("href")).toBe("/register");
    expect(screen.getByRole("link", { name: "See the product" }).getAttribute("href")).toBe("/features");
  });

  it("shows the real product in both themes, with alt text", () => {
    const { container } = render(<Home />);
    const shots = [...container.querySelectorAll("img")];
    expect(shots).toHaveLength(6);
    for (const name of ["home", "decision", "discussion"]) {
      expect(shots.filter((img) => img.getAttribute("src")?.includes(`${name}-light`))).toHaveLength(1);
      expect(shots.filter((img) => img.getAttribute("src")?.includes(`${name}-dark`))).toHaveLength(1);
    }
    expect(shots.every((img) => (img.getAttribute("alt") ?? "").length > 20)).toBe(true);
  });

  it("walks the loop in order, lists eight features and three numbers", () => {
    render(<Home />);
    const loop = screen.getByRole("list", { name: "The Commons loop" });
    expect(within(loop).getAllByRole("listitem").map((item) => item.textContent?.replace("→", ""))).toEqual(["Discuss", "Decide", "Document", "Do", "Review"]);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(11);
    expect(within(screen.getByRole("region", { name: "Commons in numbers" })).getAllByRole("definition").map((value) => value.textContent)).toEqual(["0", "90", "$0"]);
  });

  it("links only to landing pages and sign-up", () => {
    const { container } = render(<Home />);
    const links = [...container.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')].map((link) => link.getAttribute("href") ?? "");
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((href) => !LANDING_PATHS.has(href))).toEqual([]);
  });
});
