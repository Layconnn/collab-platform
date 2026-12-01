import type { Metadata } from "next";
import Link from "next/link";
import { Accessibility, ArrowRight, Cookie, Download, FileLock2, Fingerprint, GitPullRequest, Gauge, KeyRound, Link2, Mail, ScrollText, ShieldCheck, Trash2, Upload, Code2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Card, display, eyebrow, h2, label, primary, secondary, wrap } from "@/components/marketing/landing";
import { ProductShot } from "@/components/marketing/ProductShot";

export const metadata: Metadata = {
  title: "Security | Commons",
  description: "How Commons protects your account, your files and your record: two-step sign-in, sessions and a security log, private files, rate limits, data export and accessibility.",
};

// Security (landing pages PRD, FR-7). Every claim matches the code: argon2id
// in auth.service.ts, AES-256-GCM for authenticator secrets, hashed recovery
// codes and invite tokens, strict cookies in auth-cookies.ts, Redis rate
// limits on the routers, private R2 storage in files/storage.ts.
type Item = { icon: LucideIcon; title: string; body: string };
type Group = { id: string; name: string; title: string; items: Item[] };

const GROUPS: Group[] = [
  {
    id: "sign-in", name: "Signing in", title: "Hard to break into.",
    items: [
      { icon: Fingerprint, title: "Passwords hashed with argon2id", body: "We never store your password, only a slow, salted hash of it." },
      { icon: KeyRound, title: "Two-step sign-in", body: "Authenticator codes; the secret is encrypted with AES-256-GCM, and the ten recovery codes are stored hashed." },
      { icon: Cookie, title: "Strict session cookies", body: "HTTP-only, SameSite=Strict and Secure, so scripts and other sites cannot read or send them." },
      { icon: Gauge, title: "Rate limits", body: "Sign-in, sign-up, posting, reviews, uploads and invites are limited per person and address." },
    ],
  },
  {
    id: "account", name: "Your account", title: "You can see what happens to it.",
    items: [
      { icon: ShieldCheck, title: "Sessions", body: "Every device signed in to your account, and a way to sign any of them out at once." },
      { icon: ScrollText, title: "Security log", body: "90 days of sign-ins, two-step changes, password and email changes." },
      { icon: Mail, title: "Email changes", body: "A code goes to the new address, and a notice to the old one." },
      { icon: Link2, title: "Invite links", body: "Shown once and stored hashed, with a role, an expiry and an optional use limit." },
    ],
  },
  {
    id: "files", name: "Files and content", title: "Private by default.",
    items: [
      { icon: Upload, title: "Private storage", body: "Files go straight from your browser to a private bucket through a signed link." },
      { icon: FileLock2, title: "Short-lived downloads", body: "Each download checks you are a member, then uses a link that expires in minutes." },
      { icon: Code2, title: "Safe Markdown", body: "Rich text is sanitized before it is shown, so a message cannot run code in your browser." },
      { icon: GitPullRequest, title: "Careful changes", body: "Every change passes tests, a dependency audit and a secret scan; production database changes need an approval." },
    ],
  },
  {
    id: "data", name: "Your data", title: "Yours to take, or to delete.",
    items: [
      { icon: Download, title: "Download everything", body: "Your profile, posts, decisions and settings as one JSON file." },
      { icon: Trash2, title: "Close your account", body: "30 days to change your mind; then your personal data is erased and your posts read \"Former member\"." },
      { icon: Accessibility, title: "Accessible", body: "Every signed-in page passes WCAG 2.2 AA in light and dark; reduced motion and transparency are respected." },
    ],
  },
];

export default function Security() {
  return <>
    <section className={`${wrap} pt-16 sm:pt-20`}>
      <span className={eyebrow}>Security</span>
      <h1 className={`${display} mt-5 max-w-[15ch] text-[clamp(3rem,7vw,5.5rem)]`}>Your record, <span className="text-[var(--mk-coral)]">protected.</span></h1>
      <p className="mt-6 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)] sm:text-[19px]">A decision record is only useful if people trust it. Here is how Commons protects your account, your files and the record itself, in plain words.</p>
    </section>

    <section aria-label="Sessions in Commons" className={`${wrap} mt-14 sm:mt-16`}>
      <ProductShot name="sessions" eager alt="Settings, Security, Sessions: every device signed in to the account, with the current one marked" />
    </section>

    {GROUPS.map((group) => <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className={`${wrap} mt-24 scroll-mt-24 sm:mt-28`}>
      <span className={label}>{group.name}</span>
      <h2 id={`${group.id}-title`} className={`${h2} mt-3.5`}>{group.title}</h2>
      <div className={`mt-8 grid gap-4 sm:grid-cols-2 ${group.items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {group.items.map((item) => <Card key={item.title} compact icon={item.icon} title={item.title}>{item.body}</Card>)}
      </div>
    </section>)}

    <section className={`${wrap} mt-24 text-center sm:mt-28`}>
      <div className="glass rounded-[32px] px-6 py-14 sm:px-7 sm:py-16">
        <h2 className={`${display} text-[clamp(2.25rem,5vw,3.75rem)]`}>Found a security problem?</h2>
        <p className="mx-auto mt-4 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)]">Please report it privately through GitHub&rsquo;s private vulnerability reporting, not in a public issue, so it can be fixed before anyone else knows.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="https://github.com/Layconnn/collab-platform/security/advisories/new" className={primary}>Report a vulnerability<ArrowRight size={17} aria-hidden="true" /></a>
          <Link href="/privacy" className={secondary}>Read the privacy notice</Link>
        </div>
      </div>
    </section>
  </>;
}
