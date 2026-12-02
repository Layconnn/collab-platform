import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Changelog from "@/app/(marketing)/changelog/page";
import Roadmap from "@/app/(marketing)/roadmap/page";
import Security from "@/app/(marketing)/security/page";
import { RELEASES } from "./changelog";

const LANDING_PATHS = new Set(["/", "/login", "/register", "/features", "/decisions", "/security", "/changelog", "/roadmap", "/about", "/terms", "/privacy"]);

function internalLinks(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')].map((link) => link.getAttribute("href") ?? "");
}

describe("Security", () => {
  afterEach(cleanup);

  it("covers signing in, the account, files and data, with no dead links", () => {
    const { container } = render(<Security />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    for (const id of ["sign-in", "account", "files", "data"]) expect(container.querySelector(`#${id}`)).toBeTruthy();
    for (const title of ["Passwords hashed with argon2id", "Two-step sign-in", "Short-lived downloads", "Download everything"]) {
      expect(screen.getByRole("heading", { level: 3, name: title })).toBeTruthy();
    }
    expect(internalLinks(container).filter((href) => !LANDING_PATHS.has(href))).toEqual([]);
    // Private vulnerability reporting is enabled on the repository.
    expect(screen.getByRole("link", { name: /Report a vulnerability/ }).getAttribute("href")).toBe("https://github.com/Layconnn/collab-platform/security/advisories/new");
  });
});

describe("Changelog", () => {
  afterEach(cleanup);

  it("lists every release newest first, each linking to its pull request", () => {
    render(<Changelog />);
    const releases = within(screen.getByRole("list", { name: "Releases" })).getAllByRole("article");
    expect(releases).toHaveLength(RELEASES.length);
    const dates = RELEASES.map((release) => release.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(new Set(RELEASES.map((release) => release.pr)).size).toBe(RELEASES.length);
    const first = releases[0]!;
    expect(within(first).getByRole("heading", { level: 2 }).textContent).toBe(RELEASES[0]!.title);
    expect(within(first).getByRole("link").getAttribute("href")).toBe(`https://github.com/Layconnn/collab-platform/pull/${RELEASES[0]!.pr}`);
    expect(first.closest("li")?.querySelector("time")?.getAttribute("dateTime")).toBe(RELEASES[0]!.date);
  });
});

describe("Roadmap", () => {
  afterEach(cleanup);

  it("shows seven horizons in order, with H1 now and H2 next", () => {
    const { container } = render(<Roadmap />);
    const horizons = within(screen.getByRole("list", { name: "Horizons" })).getAllByRole("article");
    expect(horizons.map((horizon) => within(horizon).getByRole("heading", { level: 2 }).textContent)).toEqual([
      "Foundations and daily use", "Signature depth", "Real time", "Knowledge", "Work", "Intelligence", "Enterprise",
    ]);
    expect(within(horizons[0]!).getByText("Now")).toBeTruthy();
    expect(within(horizons[1]!).getByText("Next")).toBeTruthy();
    expect(within(horizons[0]!).getAllByText("(live)").length).toBeGreaterThan(5);
    expect(internalLinks(container).filter((href) => !LANDING_PATHS.has(href))).toEqual([]);
  });
});
