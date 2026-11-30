import type { Metadata } from "next";

import { RELEASES } from "@/components/marketing/changelog";
import { display, eyebrow, wrap } from "@/components/marketing/landing";

export const metadata: Metadata = {
  title: "Changelog | Commons",
  description: "Every Commons release to production, newest first, with what shipped.",
};

const REPO = "https://github.com/Layconnn/collab-platform/pull";

function formatDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

// Changelog (landing pages PRD, FR-8): production releases, newest first.
export default function Changelog() {
  return <>
    <section className={`${wrap} pt-16 sm:pt-20`}>
      <span className={eyebrow}>Changelog</span>
      <h1 className={`${display} mt-5 max-w-[15ch] text-[clamp(3rem,7vw,5.5rem)]`}>What shipped, and <span className="text-[var(--mk-coral)]">when.</span></h1>
      <p className="mt-6 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)] sm:text-[19px]">Every release to production, newest first. Each links to its release pull request, so you can read exactly what changed.</p>
    </section>

    <ol aria-label="Releases" className={`${wrap} mt-16 grid gap-5 sm:mt-20`}>
      {RELEASES.map((release) => <li key={release.pr} className="grid gap-3 md:grid-cols-[11rem_1fr] md:gap-8">
        <div className="md:pt-7">
          <time dateTime={release.date} className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--mk-faint)]">{formatDate(release.date)}</time>
        </div>
        <article aria-labelledby={`release-${release.pr}`} className="glass rounded-[22px] p-6 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id={`release-${release.pr}`} className="text-xl font-semibold">{release.title}</h2>
            <a href={`${REPO}/${release.pr}`} className="text-sm font-medium text-[var(--mk-accent)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">Release {release.pr}<span className="sr-only"> on GitHub</span></a>
          </div>
          <ul className="mt-3 grid list-disc gap-1.5 pl-5 text-[15px] leading-relaxed text-[var(--mk-muted)] marker:text-[var(--mk-faint)]">
            {release.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </article>
      </li>)}
    </ol>
  </>;
}
