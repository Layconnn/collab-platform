import type { ReactNode } from "react";

import { display, eyebrow, wrap } from "@/components/marketing/landing";

// A readable legal page: title, last-updated date, an on-page contents list
// and numbered sections (landing pages PRD, FR-10).
export type LegalSection = { id: string; title: string; body: ReactNode };

export function LegalPage({ kicker, title, updated, intro, sections }: { kicker: string; title: string; updated: string; intro: ReactNode; sections: LegalSection[] }) {
  return <section className={`${wrap} pt-16 sm:pt-20`}>
    <span className={eyebrow}>{kicker}</span>
    <h1 className={`${display} mt-5 text-[clamp(2.75rem,6vw,4.5rem)]`}>{title}</h1>
    <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-[var(--mk-faint)]">Last updated <time dateTime={updated}>{new Date(`${updated}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time></p>
    <div className="mt-6 max-w-[65ch] text-[17px] leading-relaxed text-[var(--mk-muted)]">{intro}</div>
    <div className="mt-12 grid gap-10 lg:grid-cols-[15rem_1fr] lg:gap-14">
      <nav aria-label="Contents" className="lg:sticky lg:top-24 lg:self-start">
        <ol className="glass grid gap-1 rounded-[20px] p-4 text-sm">
          {sections.map((section, index) => <li key={section.id}><a href={`#${section.id}`} className="block rounded-lg px-2 py-1.5 text-[var(--mk-muted)] hover:text-[var(--mk-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">{index + 1}. {section.title}</a></li>)}
        </ol>
      </nav>
      <div className="grid max-w-[68ch] gap-10">
        {sections.map((section, index) => <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-24">
          <h2 id={`${section.id}-title`} className="text-xl font-semibold">{index + 1}. {section.title}</h2>
          <div className="mt-3 grid gap-3 text-[16px] leading-relaxed text-[var(--mk-muted)] [&_a]:text-[var(--mk-accent)] [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-[var(--mk-ink)]">{section.body}</div>
        </section>)}
      </div>
    </div>
  </section>;
}
