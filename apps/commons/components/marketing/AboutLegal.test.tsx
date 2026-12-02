import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import About from "@/app/(marketing)/about/page";
import Privacy from "@/app/(marketing)/privacy/page";
import Terms from "@/app/(marketing)/terms/page";

const LANDING_PATHS = new Set(["/", "/login", "/register", "/features", "/decisions", "/security", "/changelog", "/roadmap", "/about", "/terms", "/privacy"]);

function internalLinks(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')].map((link) => link.getAttribute("href") ?? "");
}

describe("About", () => {
  afterEach(cleanup);

  it("states the purpose, four values and what Commons is not", () => {
    const { container } = render(<About />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(4);
    expect(screen.getByRole("link", { name: "Read the code on GitHub" }).getAttribute("href")).toBe("https://github.com/Layconnn/collab-platform");
    expect(internalLinks(container).filter((href) => !LANDING_PATHS.has(href))).toEqual([]);
  });
});

describe.each([
  ["Privacy", Privacy, ["collect", "where", "browser", "keep", "control", "contact"]],
  ["Terms", Terms, ["early-access", "account", "content", "use", "privacy", "changes"]],
] as const)("%s", (_name, Page, ids) => {
  afterEach(cleanup);

  it("has a dated title and a contents list that links to every section", () => {
    const { container } = render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelector("time")?.getAttribute("dateTime")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const contents = within(screen.getByRole("navigation", { name: "Contents" })).getAllByRole("link");
    expect(contents.map((link) => link.getAttribute("href"))).toEqual(ids.map((id) => `#${id}`));
    for (const id of ids) expect(container.querySelector(`#${id} h2`)).toBeTruthy();
    expect(internalLinks(container).filter((href) => !LANDING_PATHS.has(href))).toEqual([]);
  });
});

describe("Privacy", () => {
  afterEach(cleanup);

  it("names every place data is stored and how to export or delete it", () => {
    render(<Privacy />);
    for (const provider of ["Vercel", "Neon", "Upstash", "Cloudflare R2", "Resend", "Ably", "Sentry"]) expect(screen.getByText(provider)).toBeTruthy();
    expect(screen.getByText(/download everything about your account as a JSON file/)).toBeTruthy();
    expect(screen.getByText(/change your email address, or close your account/)).toBeTruthy();
  });
});
