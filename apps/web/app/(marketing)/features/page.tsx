import type { Metadata } from "next";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, AtSign, Download, FileLock2, GitBranch, History, Inbox, KeyRound, Mail, MessageSquare, MessagesSquare, Network, Pin, RefreshCw, Replace, Scale, Search, ShieldCheck, TrendingUp, Users } from "lucide-react";

import { Card, eyebrow, h2, display, label, primary, secondary, wrap } from "@/components/marketing/landing";
import { ProductShot } from "@/components/marketing/ProductShot";

export const metadata: Metadata = {
  title: "Product | Commons",
  description: "What each part of Commons does today: Home and search, decision records and reviews, threaded discussions, and security and your data.",
};

// Features (landing pages PRD, FR-5): every live feature by pillar beside a
// real screen, and what comes next. Every claim matches shipped code; "Next"
// items are Horizon 2 in the roadmap.
type Item = { icon: LucideIcon; title: string; body: string };
type Pillar = { id: string; name: string; title: string; shot: "search" | "decision" | "history" | "sessions"; alt: string; items: Item[]; more?: { href: string; text: string } };

const PILLARS: Pillar[] = [
  {
    id: "home", name: "Home and navigation", title: "Start each day with what needs you.", shot: "search",
    alt: "Search across every workspace for 'queue': decisions first, then discussions, with filters for workspace, status and date",
    items: [
      { icon: Inbox, title: "Needs you", body: "Reviews, mentions and replies waiting on you, in one place on Home." },
      { icon: TrendingUp, title: "Workspace pulse", body: "Each workspace's week at a glance, and what was decided." },
      { icon: Search, title: "Search and Ctrl K", body: "One search across discussions, replies and decisions; jump anywhere from the keyboard." },
      { icon: Mail, title: "Daily digest", body: "One email at the hour you choose, in your time zone; leave out any workspace." },
    ],
  },
  {
    id: "decisions", name: "Decisions", title: "The reason Commons exists.", shot: "decision",
    alt: "A proposal with its outcome, rationale and alternatives, and a review with one of two approvals",
    items: [
      { icon: Scale, title: "Decision records", body: "Question, outcome, rationale, alternatives and follow-up, linked to the discussion." },
      { icon: Users, title: "Reviews", body: "Ask named reviewers; require everyone, or at least a set number, to approve." },
      { icon: Replace, title: "Replacement", body: "Replace a decision with a reason; the chain stays readable from either end." },
      { icon: History, title: "Revision history", body: "Every create, edit, finalize and replace is a version you can read." },
    ],
    more: { href: "/decisions", text: "Decisions in depth" },
  },
  {
    id: "conversations", name: "Conversations", title: "Talk that stays findable.", shot: "history",
    alt: "A discussion's history: the current version and the original, with removed words struck through and added words highlighted",
    items: [
      { icon: MessagesSquare, title: "Threaded replies", body: "Up to eight levels deep, so each answer stays under its question." },
      { icon: AtSign, title: "Mentions and reactions", body: "Bring people in with @; react instead of writing +1." },
      { icon: Pin, title: "Pins and follows", body: "Keep the answer on top; follow the discussions you care about." },
      { icon: MessageSquare, title: "Edit history", body: "See every earlier version, with what each edit changed." },
    ],
  },
  {
    id: "security", name: "Security and your data", title: "Built to be trusted with the record.", shot: "sessions",
    alt: "Settings, Security, Sessions: every device signed in to the account, with the current one marked",
    items: [
      { icon: KeyRound, title: "Two-step sign-in", body: "Authenticator codes and ten recovery codes; secrets stored encrypted." },
      { icon: ShieldCheck, title: "Sessions and log", body: "Every signed-in device, and 90 days of security events." },
      { icon: Download, title: "Export and close", body: "Your data as JSON; 30 days to change your mind after closing." },
      { icon: FileLock2, title: "Private files", body: "Short-lived signed links; 1 GB per workspace." },
    ],
    more: { href: "/security", text: "How Commons is secured" },
  },
];

const NEXT: Item[] = [
  { icon: RefreshCw, title: "Revisit dates", body: "Record the assumptions behind a decision; Commons reminds the owner to check them." },
  { icon: Network, title: "Decision graph", body: "See what depends on what, and what replaced what, across a workspace." },
  { icon: GitBranch, title: "Open questions and dissent", body: "Keep what is still unknown, and who disagreed and why, on the record." },
];

export default function Features() {
  return <>
    <section className={`${wrap} pt-16 sm:pt-20`}>
      <span className={eyebrow}>Product</span>
      <h1 className={`${display} mt-5 max-w-[15ch] text-[clamp(3rem,7vw,5.5rem)]`}>Everything a team needs to keep its <span className="text-[var(--mk-coral)]">reasoning.</span></h1>
      <p className="mt-6 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)] sm:text-[19px]">From the first discussion to the finalized decision. Here is what each part of Commons does today, and what comes next.</p>
      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2.5">
        {PILLARS.map((pillar) => <a key={pillar.id} href={`#${pillar.id}`} className="glass rounded-full px-3.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">{pillar.name}</a>)}
      </nav>
    </section>

    {PILLARS.map((pillar, index) => <section key={pillar.id} id={pillar.id} aria-labelledby={`${pillar.id}-title`} className={`${wrap} mt-24 grid scroll-mt-24 items-center gap-8 sm:mt-28 lg:gap-14 ${index % 2 ? "lg:grid-cols-[1.2fr_1fr]" : "lg:grid-cols-[1fr_1.2fr]"}`}>
      <div className={index % 2 ? "lg:order-2" : ""}>
        <span className={eyebrow}>{pillar.name}</span>
        <h2 id={`${pillar.id}-title`} className={`${h2} mt-4`}>{pillar.title}</h2>
        <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
          {pillar.items.map((item) => <Card key={item.title} compact icon={item.icon} title={item.title}>{item.body}</Card>)}
        </div>
        {pillar.more ? <Link href={pillar.more.href} className={`${secondary} mt-6`}>{pillar.more.text}</Link> : null}
      </div>
      <div className={index % 2 ? "lg:order-1" : ""}><ProductShot name={pillar.shot} alt={pillar.alt} eager={index === 0} /></div>
    </section>)}

    <section aria-labelledby="next-title" className={`${wrap} mt-24 sm:mt-28`}>
      <span className={label}>Coming next</span>
      <h2 id="next-title" className={`${h2} mt-3.5`}>The signature features, in progress.</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {NEXT.map((item) => <Card key={item.title} compact kicker="Next · Horizon 2" icon={item.icon} title={item.title}>{item.body}</Card>)}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/register" className={primary}>Get started free<ArrowRight size={17} aria-hidden="true" /></Link>
        <Link href="/roadmap" className={secondary}>See the roadmap</Link>
      </div>
    </section>
  </>;
}
