import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Download, FileText, History, Inbox, KeyRound, Mail, MessageSquare, Scale, Search, ShieldCheck, Users } from "lucide-react";

import { ProductShot } from "@/components/marketing/ProductShot";

export const metadata: Metadata = {
  title: "Commons | Where your team's reasoning lives",
  description: "Discuss, decide and keep the why. Decisions in Commons link to the conversation that produced them, with reviews and a full edit history.",
};

// Home (landing pages PRD, FR-4). Every claim here matches shipped code.
const LOOP = ["Discuss", "Decide", "Document", "Do", "Review"];

const FEATURES = [
  { icon: Scale, title: "Decision records", body: "Question, outcome, reasons and alternatives, linked to the discussion they came from." },
  { icon: Users, title: "Reviews before finalizing", body: "Ask named reviewers; require everyone or at least a set number to approve." },
  { icon: MessageSquare, title: "Threaded discussions", body: "Replies nested where they belong, with mentions, reactions and pinned answers." },
  { icon: History, title: "Edit history", body: "Every edit is kept, with what changed, so the record stays honest." },
  { icon: Search, title: "Search and Ctrl K", body: "One search across discussions, replies and decisions, a keystroke away." },
  { icon: Inbox, title: "Needs you", body: "Reviews, mentions and replies waiting on you, in one place." },
  { icon: Mail, title: "Daily digest", body: "One email a day at the hour you choose, in your own time zone." },
  { icon: FileText, title: "Files", body: "Images, PDFs and documents in discussions and decisions, stored privately." },
];

const SECURITY = [
  { icon: KeyRound, title: "Two-step sign-in", body: "Authenticator codes and ten recovery codes; secrets stored encrypted." },
  { icon: ShieldCheck, title: "Sessions and a security log", body: "See every signed-in device, sign one out, read 90 days of events." },
  { icon: Download, title: "Your data is yours", body: "Download everything as JSON; close your account with 30 days to change your mind." },
];

const STATS = [
  { value: "0", label: "WCAG 2.2 AA violations, light and dark" },
  { value: "90", label: "days of security events you can read" },
  { value: "$0", label: "a month while teams try it" },
];

const display = "font-[family-name:var(--font-cormorant-display),Georgia,serif] font-semibold leading-[1.04] tracking-[-0.01em] [font-variant-numeric:lining-nums] text-balance";
const h2 = `${display} text-[clamp(2.25rem,4.4vw,3.375rem)]`;
const eyebrow = "inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--mk-coral)] before:size-[7px] before:rounded-full before:bg-[var(--mk-coral)] before:content-['']";
const label = "font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--mk-faint)]";
const wrap = "mx-auto max-w-[1180px] px-5 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";
const primary = `inline-flex h-12 items-center gap-2 rounded-full bg-[var(--mk-ink)] px-5 text-[15px] font-semibold text-[var(--mk-bg)] ${focus}`;
const secondary = `glass inline-flex h-12 items-center rounded-full px-5 text-[15px] font-semibold text-[var(--mk-ink)] ${focus}`;

function Card({ icon: Icon, title, children }: { icon: typeof Scale; title: string; children: ReactNode }) {
  return <div className="glass rounded-[22px] p-6">
    <span aria-hidden="true" className="grid size-[42px] place-items-center rounded-xl border border-[color-mix(in_srgb,var(--mk-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--mk-accent)_10%,transparent)] text-[var(--mk-accent)]"><Icon size={20} strokeWidth={1.8} /></span>
    <h3 className="mb-1.5 mt-3.5 text-lg font-semibold">{title}</h3>
    <p className="text-[15px] leading-relaxed text-[var(--mk-muted)]">{children}</p>
  </div>;
}

function Ticks({ items }: { items: string[] }) {
  return <ul className="mt-5 grid gap-2.5 text-[15px] text-[var(--mk-muted)]">
    {items.map((item) => <li key={item} className="flex gap-2.5"><span aria-hidden="true" className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--mk-accent)_16%,transparent)] text-[var(--mk-accent)]"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 12 4 4 8-8" /></svg></span>{item}</li>)}
  </ul>;
}

function Chip({ dot, children, className = "" }: { dot: string; children: ReactNode; className?: string }) {
  return <div className={`glass items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium ${className}`}><span aria-hidden="true" className="size-2 rounded-full" style={{ background: dot }} />{children}</div>;
}

export default function Home() {
  return <>
    <section className={`${wrap} pt-16 text-center sm:pt-24`}>
      <span className={eyebrow}>Decisions, with their reasons</span>
      <h1 className={`${display} mx-auto mt-5 max-w-[15ch] text-[clamp(3rem,8vw,6.5rem)]`}>Where your team&rsquo;s <span className="text-[var(--mk-coral)]">reasoning</span> lives.</h1>
      <p className="mx-auto mt-6 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)] sm:text-[19px]">Discuss, decide and keep the why. Decisions in Commons link to the conversation that produced them, so months later anyone can see what was decided, by whom, and why.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/register" className={primary}>Get started free<ArrowRight size={17} aria-hidden="true" /></Link>
        <Link href="/features" className={secondary}>See the product</Link>
      </div>
    </section>

    <section aria-label="Commons Home" className={`${wrap} relative mt-14 sm:mt-18`}>
      <ProductShot name="home" eager alt="The Commons Home: a briefing of what needs you, with a mention to reply to and a proposal waiting on review" />
      <Chip dot="var(--mk-coral)" className="absolute -left-1.5 top-[24%] hidden md:inline-flex">Review requested · 1 of 2 approved</Chip>
      <Chip dot="var(--mk-accent)" className="absolute -right-1.5 top-[56%] hidden md:inline-flex">Decided: Adopt Playwright for end-to-end tests</Chip>
    </section>

    <section className={`${wrap} mt-24 text-center sm:mt-28`}>
      <span className={label}>One loop</span>
      <h2 className={`${h2} mt-3.5`}>Every feature serves the same loop.</h2>
      <ol aria-label="The Commons loop" className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        {LOOP.map((step, index) => <li key={step} className="flex items-center gap-2.5">
          {index > 0 ? <span aria-hidden="true" className="text-[var(--mk-faint)]">→</span> : null}
          <span className={`glass rounded-full px-3.5 py-2 text-sm font-medium ${step === "Decide" ? "!border-[color-mix(in_srgb,var(--mk-coral)_45%,transparent)]" : ""}`}>{step}</span>
        </li>)}
      </ol>
    </section>

    <section className={`${wrap} mt-24 grid items-center gap-8 sm:mt-28 lg:grid-cols-[1fr_1.25fr] lg:gap-14`}>
      <div>
        <span className={eyebrow}>Decision records</span>
        <h2 className={`${h2} mt-4`}>Decide in the open, and keep the why.</h2>
        <Ticks items={["Promote a discussion into a proposal that links back to it", "Ask reviewers; approvals and objections are recorded", "Replace a decision with a reasoned link, so the chain stays readable"]} />
      </div>
      <ProductShot name="decision" alt="A decision record: the proposed outcome, rationale, alternatives considered, and a review with one of two approvals" />
    </section>

    <section className={`${wrap} mt-24 grid items-center gap-8 sm:mt-28 lg:grid-cols-[1.25fr_1fr] lg:gap-14`}>
      <div className="lg:order-2">
        <span className={eyebrow}>Discussions</span>
        <h2 className={`${h2} mt-4`}>Keep the answer attached to the question.</h2>
        <Ticks items={["Threaded replies, mentions and reactions", "Pin the answer; follow what matters to you", "Every edit kept, with what changed"]} />
      </div>
      <div className="lg:order-1"><ProductShot name="discussion" alt="A discussion with its context, an attached diagram, and the two decisions it produced" /></div>
    </section>

    <section className={`${wrap} mt-24 sm:mt-28`}>
      <span className={label}>Everything in the box</span>
      <h2 className={`${h2} mt-3.5 max-w-[18ch]`}>Built for small teams that think in writing.</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature) => <Card key={feature.title} icon={feature.icon} title={feature.title}>{feature.body}</Card>)}
      </div>
    </section>

    <section className={`${wrap} mt-24 grid items-center gap-8 sm:mt-28 lg:grid-cols-[1fr_1.25fr] lg:gap-14`}>
      <div>
        <span className={eyebrow}>Security</span>
        <h2 className={`${h2} mt-4`}>Your record, protected.</h2>
        <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)]">Private files behind signed links, rate limits on sensitive actions, and every signed-in page audited against WCAG 2.2 AA in light and dark.</p>
        <Link href="/security" className={`${secondary} mt-6`}>How Commons is secured</Link>
      </div>
      <div className="grid gap-3.5">
        {SECURITY.map((item) => <Card key={item.title} icon={item.icon} title={item.title}>{item.body}</Card>)}
      </div>
    </section>

    <section aria-label="Commons in numbers" className={`${wrap} mt-24 sm:mt-28`}>
      <dl className="glass grid gap-6 rounded-[28px] p-8 sm:grid-cols-3 sm:p-10">
        {STATS.map((stat) => <div key={stat.label} className="flex flex-col-reverse">
          <dt className="mt-1 text-sm text-[var(--mk-muted)]">{stat.label}</dt>
          <dd className={`${display} text-[3.25rem] leading-none`}>{stat.value}</dd>
        </div>)}
      </dl>
    </section>

    <section className={`${wrap} mt-24 text-center sm:mt-28`}>
      <div className="glass rounded-[32px] px-6 py-14 sm:px-7 sm:py-16">
        <h2 className={`${display} text-[clamp(2.5rem,5.4vw,4.25rem)]`}>Give your next decision a <span className="text-[var(--mk-coral)]">home.</span></h2>
        <p className="mx-auto mt-4 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)]">Free while Commons is in early access. Bring your team; it takes a minute.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/register" className={primary}>Create a workspace<ArrowRight size={17} aria-hidden="true" /></Link>
          <Link href="/roadmap" className={secondary}>See what&rsquo;s next</Link>
        </div>
      </div>
    </section>
  </>;
}
