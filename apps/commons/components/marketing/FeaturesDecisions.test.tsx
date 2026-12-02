import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Decisions from "@/app/(marketing)/decisions/page";
import Features from "@/app/(marketing)/features/page";

const LANDING_PATHS = new Set(["/", "/login", "/register", "/features", "/decisions", "/security", "/changelog", "/roadmap", "/about", "/terms", "/privacy"]);

function routeLinks(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')].map((link) => link.getAttribute("href") ?? "");
}

describe("Features", () => {
  afterEach(cleanup);

  it("lists the four pillars with an in-page link to each", () => {
    const { container } = render(<Features />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const jump = screen.getByRole("navigation", { name: "On this page" });
    const anchors = within(jump).getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(anchors).toEqual(["#home", "#decisions", "#conversations", "#security"]);
    for (const anchor of anchors) expect(container.querySelector(anchor ?? "")).toBeTruthy();
  });

  it("shows four live features per pillar beside a real screen, and three next items", () => {
    const { container } = render(<Features />);
    for (const id of ["home", "decisions", "conversations", "security"]) {
      const section = container.querySelector<HTMLElement>(`#${id}`);
      expect(within(section!).getAllByRole("heading", { level: 3 })).toHaveLength(4);
      expect(section!.querySelectorAll("img")).toHaveLength(2);
    }
    expect(screen.getAllByText("Next · Horizon 2")).toHaveLength(3);
    expect(routeLinks(container).filter((href) => !LANDING_PATHS.has(href))).toEqual([]);
  });
});

describe("Decisions", () => {
  afterEach(cleanup);

  it("walks a worked record and the lifecycle in order", () => {
    const { container } = render(<Decisions />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const record = container.querySelector("dl");
    expect(within(record!).getAllByRole("term").map((term) => term.textContent)).toEqual(["Question", "Outcome", "Rationale", "Alternatives", "Follow-up", "Came from"]);
    const lifecycle = screen.getByRole("heading", { name: "From proposal to replacement." }).parentElement!.querySelector("ol")!;
    expect(within(lifecycle).getAllByRole("heading", { level: 3 }).map((step) => step.textContent)).toEqual(["Proposal", "Review", "Decided", "Replaced"]);
  });

  it("shows reviews, replacement and history beside real screens", () => {
    const { container } = render(<Decisions />);
    for (const title of ["Agreement you can point to.", "Change your mind in the open.", "Nothing is edited silently."]) {
      expect(screen.getByRole("heading", { level: 2, name: title })).toBeTruthy();
    }
    expect(container.querySelectorAll("img")).toHaveLength(6);
    expect(routeLinks(container).filter((href) => !LANDING_PATHS.has(href))).toEqual([]);
  });
});
