import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { display, eyebrow, label, primary, secondary, wrap } from "@/components/marketing/landing";

export const metadata: Metadata = {
  title: "Roadmap | Commons",
  description: "Where Commons is going: seven horizons, from daily use to enterprise, what is live today and what comes next.",
};

// Roadmap (landing pages PRD, FR-9). Mirrors documentation/ROADMAP-commons.md;
// update both together.
type Status = "Now" | "Next" | "Later";
type Horizon = { id: string; name: string; status: Status; goal: string; items: string[]; live?: string[]; gate: string };

const HORIZONS: Horizon[] = [
  {
    id: "H1", name: "Foundations and daily use", status: "Now", goal: "Make Commons findable and usable every day.",
    live: ["Search and Ctrl K", "Event log and activity", "The new Home", "Markdown, reactions, follow and pin", "Decision reviews", "Daily digest email", "File uploads", "Invite links", "Edit history", "Settings", "Dashboard redesign", "Workspace settings", "Landing pages", "Live updates"],
    items: [],
    gate: "A test team of 3 to 5 people uses Commons daily for a week without moving threads back to chat.",
  },
  {
    id: "H2", name: "Signature depth", status: "Next", goal: "Make decisions the reason to use Commons.",
    items: ["Promote to decision", "Open questions", "Recorded dissent", "Decision types and templates", "Options matrix", "Confidence", "Revisit dates and assumptions", "Outcome reviews", "Decision graph", "Timeline and health", "Saved views"],
    gate: "Teams return to old decisions and use revisits; at least one decision is replaced through Commons.",
  },
  {
    id: "H3", name: "Real time", status: "Later", goal: "Quick talk without another chat tool.",
    items: ["Channels", "Direct messages", "Presence", "Polls", "Reminders", "Slash commands", "Installable app"],
    gate: "Quick talk happens in Commons instead of a separate chat tool.",
  },
  {
    id: "H4", name: "Knowledge", status: "Later", goal: "Write the specs that produce decisions.",
    items: ["Pages", "Block editor", "Templates", "Backlinks", "Decision embeds", "Block comments", "Page history", "Databases", "Collaborative editing", "Verified pages", "Meeting notes to decisions"],
    gate: "Proposals are written in Commons instead of an external editor.",
  },
  {
    id: "H5", name: "Work", status: "Later", goal: "Turn decisions into tracked work.",
    items: ["Tasks from follow-ups", "Projects and boards", "Cycles", "GitHub integration", "\"Why is this here?\"", "Automations", "ADR export"],
    gate: "Follow-up work is tracked in Commons and links back to its decision.",
  },
  {
    id: "H6", name: "Intelligence", status: "Later", goal: "Read the record so people do not have to.",
    items: ["Catch me up", "Ask the workspace", "Draft a decision", "Contradiction and duplicate checks", "Smart digest", "Cited sources throughout"],
    gate: "People use the brief instead of scrolling back.",
  },
  {
    id: "H7", name: "Enterprise", status: "Later", goal: "Meet a larger team's admin needs.",
    items: ["Organizations and teams", "Granular permissions", "Guests", "Audit log", "API and webhooks", "Imports", "SSO and SCIM", "Export and retention"],
    gate: "A team larger than 20 could adopt Commons.",
  },
];

const STATUS_STYLE: Record<Status, string> = {
  Now: "bg-[color-mix(in_srgb,var(--mk-accent)_16%,transparent)] text-[var(--mk-accent)]",
  Next: "bg-[color-mix(in_srgb,var(--mk-coral)_14%,transparent)] text-[var(--mk-coral)]",
  Later: "bg-[color-mix(in_srgb,var(--mk-ink)_8%,transparent)] text-[var(--mk-muted)]",
};

function Pill({ children, live = false }: { children: string; live?: boolean }) {
  return <li className={`rounded-full border px-3 py-1 text-[13px] ${live ? "border-[color-mix(in_srgb,var(--mk-accent)_35%,transparent)] text-[var(--mk-ink)]" : "border-[var(--mk-line)] text-[var(--mk-muted)]"}`}>
    {live ? <span aria-hidden="true" className="mr-1.5 text-[var(--mk-accent)]">✓</span> : null}{children}{live ? <span className="sr-only"> (live)</span> : null}
  </li>;
}

export default function Roadmap() {
  return <>
    <section className={`${wrap} pt-16 sm:pt-20`}>
      <span className={eyebrow}>Roadmap</span>
      <h1 className={`${display} mt-5 max-w-[15ch] text-[clamp(3rem,7vw,5.5rem)]`}>Seven horizons, <span className="text-[var(--mk-coral)]">one loop.</span></h1>
      <p className="mt-6 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)] sm:text-[19px]">Each horizon deepens the same loop: discuss, decide, document, do, review. A horizon is done when its gate is met by a real team, not when its list is.</p>
    </section>

    <ol aria-label="Horizons" className={`${wrap} mt-16 grid gap-5 sm:mt-20`}>
      {HORIZONS.map((horizon) => <li key={horizon.id}>
        <article aria-labelledby={`${horizon.id}-title`} className={`rounded-[24px] p-6 sm:p-8 ${horizon.status === "Later" ? "border border-[var(--mk-line)]" : "glass"}`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-medium tracking-[0.12em] text-[var(--mk-faint)]">{horizon.id}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[horizon.status]}`}>{horizon.status}</span>
          </div>
          <h2 id={`${horizon.id}-title`} className={`${display} mt-3 text-[clamp(1.875rem,3.4vw,2.5rem)]`}>{horizon.name}</h2>
          <p className="mt-1.5 text-[17px] text-[var(--mk-muted)]">{horizon.goal}</p>
          {horizon.live ? <>
            <h3 className={`${label} mt-6`}>Live</h3>
            <ul className="mt-2.5 flex flex-wrap gap-2">{horizon.live.map((item) => <Pill key={item} live>{item}</Pill>)}</ul>
          </> : null}
          {horizon.items.length ? <>
            <h3 className={`${label} mt-6`}>{horizon.live ? "In progress" : "Planned"}</h3>
            <ul className="mt-2.5 flex flex-wrap gap-2">{horizon.items.map((item) => <Pill key={item}>{item}</Pill>)}</ul>
          </> : null}
          <p className="mt-6 border-t border-[var(--mk-line)] pt-4 text-[15px] leading-relaxed text-[var(--mk-muted)]"><span className="font-semibold text-[var(--mk-ink)]">Gate: </span>{horizon.gate}</p>
        </article>
      </li>)}
    </ol>

    <section className={`${wrap} mt-16 flex flex-wrap gap-3`}>
      <Link href="/register" className={primary}>Get started free<ArrowRight size={17} aria-hidden="true" /></Link>
      <Link href="/changelog" className={secondary}>Read the changelog</Link>
    </section>
  </>;
}
