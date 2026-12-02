import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Ticks, display, eyebrow, h2, label, primary, secondary, wrap } from "@/components/marketing/landing";
import { ProductShot } from "@/components/marketing/ProductShot";

export const metadata: Metadata = {
  title: "Decisions | Commons",
  description: "How a decision record works in Commons: proposals, reviews, finalizing, replacement with a reason, and a revision history that keeps earlier reasoning visible.",
};

// Decisions (landing pages PRD, FR-6): decision records in depth, with a
// worked example. Rules described here match decision.service.ts and
// decision-review.service.ts.
const RECORD = [
  { term: "Question", value: "Move notifications to Vercel Queues" },
  { term: "Outcome", value: "Vercel Queues, with retries and a dead-letter topic." },
  { term: "Rationale", value: "Railway's free tier ended; Vercel Queues keeps us at $0 and the worker code is shared." },
  { term: "Alternatives", value: "Pay for Railway; Upstash QStash." },
  { term: "Follow-up", value: "Move the digest job next; remove the Railway worker after a week." },
  { term: "Came from", value: "Which queue should notifications use?" },
];

const LIFECYCLE = [
  { step: "Proposal", body: "Anyone in the workspace proposes from a discussion. It links back to the conversation that produced it." },
  { step: "Review", body: "The author or a manager asks reviewers. Each approves, or objects with a note." },
  { step: "Decided", body: "A manager finalizes once there is an outcome and a rationale and the review rule is met." },
  { step: "Replaced", body: "When things change, a manager replaces it with a new decision and records why." },
];

export default function Decisions() {
  return <>
    <section className={`${wrap} pt-16 sm:pt-20`}>
      <span className={eyebrow}>Decisions</span>
      <h1 className={`${display} mt-5 max-w-[16ch] text-[clamp(3rem,7vw,5.5rem)]`}>A decision is only as good as its <span className="text-[var(--mk-coral)]">reasons.</span></h1>
      <p className="mt-6 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)] sm:text-[19px]">Chat keeps the conversation; Commons keeps the conclusion. A decision record holds what was decided, why, what else was considered, and who agreed, linked to the discussion it came from.</p>
    </section>

    <section aria-labelledby="record-title" className={`${wrap} mt-20 grid items-start gap-8 sm:mt-24 lg:grid-cols-[1fr_1.2fr] lg:gap-14`}>
      <div>
        <span className={label}>An example record</span>
        <h2 id="record-title" className={`${h2} mt-3.5`}>Everything a newcomer needs, in one place.</h2>
        <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)]">Months later, someone asks why notifications run on Vercel Queues. The answer is one link away, with the reasons and the alternatives that lost.</p>
      </div>
      <dl className="glass grid gap-4 rounded-[24px] p-6 sm:p-8">
        {RECORD.map((row) => <div key={row.term} className="grid gap-1 sm:grid-cols-[8.5rem_1fr] sm:gap-4">
          <dt className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--mk-faint)] sm:pt-1">{row.term}</dt>
          <dd className={row.term === "Outcome" ? "text-lg font-semibold" : "text-[15px] leading-relaxed text-[var(--mk-muted)]"}>{row.value}</dd>
        </div>)}
      </dl>
    </section>

    <section aria-labelledby="lifecycle-title" className={`${wrap} mt-24 sm:mt-28`}>
      <span className={label}>The lifecycle</span>
      <h2 id="lifecycle-title" className={`${h2} mt-3.5`}>From proposal to replacement.</h2>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {LIFECYCLE.map((item, index) => <li key={item.step} data-glow className="mk-glow glass rounded-[22px] p-6">
          <span className="font-mono text-xs font-medium tracking-[0.12em] text-[var(--mk-coral)]">0{index + 1}</span>
          <h3 className="mb-1.5 mt-2 text-lg font-semibold">{item.step}</h3>
          <p className="text-[15px] leading-relaxed text-[var(--mk-muted)]">{item.body}</p>
        </li>)}
      </ol>
    </section>

    <section aria-labelledby="reviews-title" className={`${wrap} mt-24 grid items-center gap-8 sm:mt-28 lg:grid-cols-[1fr_1.25fr] lg:gap-14`}>
      <div>
        <span className={eyebrow}>Reviews</span>
        <h2 id="reviews-title" className={`${h2} mt-4`}>Agreement you can point to.</h2>
        <Ticks items={["Ask named reviewers on any proposal", "Require everyone, or at least a set number, to approve", "An objection needs a note, so the disagreement is on the record", "A manager can finalize without the rule met, but must say why"]} />
      </div>
      <ProductShot name="decision" alt="A proposal under review: one of two reviewers approved, one still waiting, with the rule that everyone asked must approve" />
    </section>

    <section aria-labelledby="replace-title" className={`${wrap} mt-24 grid items-center gap-8 sm:mt-28 lg:grid-cols-[1.25fr_1fr] lg:gap-14`}>
      <div className="lg:order-2">
        <span className={eyebrow}>Replacement</span>
        <h2 id="replace-title" className={`${h2} mt-4`}>Change your mind in the open.</h2>
        <Ticks items={["Replace a decision with a new one and record why", "The old record stays readable, marked as replaced", "The replacement history shows the whole chain, from either end"]} />
      </div>
      <div className="lg:order-1"><ProductShot name="replaced" alt="A replaced decision, 'Use BullMQ for notifications', showing what replaced it, the reason, who authorized it, and the replacement history" /></div>
    </section>

    <section aria-labelledby="history-title" className={`${wrap} mt-24 grid items-center gap-8 sm:mt-28 lg:grid-cols-[1fr_1.25fr] lg:gap-14`}>
      <div>
        <span className={eyebrow}>Revision history</span>
        <h2 id="history-title" className={`${h2} mt-4`}>Nothing is edited silently.</h2>
        <Ticks items={["Creating, editing, finalizing and replacing each add a version", "Each version keeps the content as it was at that moment", "Two people editing at once cannot overwrite each other"]} />
      </div>
      <ProductShot name="revisions" alt="A decided record's follow-up notes, replacement history, and revision history starting with 'Proposal created, version 1'" />
    </section>

    <section className={`${wrap} mt-24 text-center sm:mt-28`}>
      <div className="glass rounded-[32px] px-6 py-14 sm:px-7 sm:py-16">
        <h2 className={`${display} text-[clamp(2.5rem,5.4vw,4.25rem)]`}>Record your next decision <span className="text-[var(--mk-coral)]">properly.</span></h2>
        <p className="mx-auto mt-4 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)]">Free while Commons is in early access.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/register" className={primary}>Create a workspace<ArrowRight size={17} aria-hidden="true" /></Link>
          <Link href="/features" className={secondary}>See every feature</Link>
        </div>
      </div>
    </section>
  </>;
}
