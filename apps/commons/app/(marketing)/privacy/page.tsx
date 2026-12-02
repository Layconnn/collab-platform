import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, type LegalSection } from "@/components/marketing/LegalPage";

export const metadata: Metadata = {
  title: "Privacy | Commons",
  description: "What Commons collects, where it is stored, how long it is kept, and how to export or delete it.",
};

// Privacy (landing pages PRD, FR-10). Matches the schema (User, UserSession,
// SecurityEvent), auth-cookies.ts, lib/theme.ts and server/env.ts providers.
const SECTIONS: LegalSection[] = [
  {
    id: "collect", title: "What we collect",
    body: <>
      <p><strong>Your account:</strong> your email address, username, name, an optional profile photo, and a hash of your password (never the password itself). If you turn on two-step sign-in, an encrypted authenticator secret and hashed recovery codes.</p>
      <p><strong>What you write:</strong> discussions, replies, decisions, reviews, reactions, files you attach, items you save, and the edit history of each.</p>
      <p><strong>Sign-in records:</strong> for each session, the device and browser name and your approximate country (from your connection), with sign-in and last-seen times. A security log of sign-ins and account changes.</p>
      <p><strong>Settings:</strong> your notification choices, digest hour and time zone, and appearance preferences.</p>
      <p>We do not use advertising, analytics trackers or third-party cookies, and we do not sell or share your data for marketing.</p>
    </>,
  },
  {
    id: "where", title: "Where it is stored",
    body: <>
      <p>Commons runs on services that store or carry data on our behalf:</p>
      <ul>
        <li><strong>Vercel</strong> hosts the application.</li>
        <li><strong>Neon</strong> (PostgreSQL) holds your account, content and records.</li>
        <li><strong>Upstash</strong> (Redis) holds short-lived data such as rate-limit counters and caches.</li>
        <li><strong>Cloudflare R2</strong> holds files and profile photos in a private bucket.</li>
        <li><strong>Resend</strong> sends email: email-change codes and notices, and the daily digest.</li>
        <li><strong>Ably</strong> carries live-update signals to open pages. They name what changed by id only (for example &ldquo;a reply in discussion 123&rdquo;), never the content, which your browser then loads from Commons.</li>
        <li><strong>Sentry</strong>, when error reporting is on, receives technical details of errors so we can fix them.</li>
      </ul>
    </>,
  },
  {
    id: "browser", title: "Cookies and your browser",
    body: <>
      <p>Two cookies keep you signed in. They are HTTP-only, so scripts cannot read them, and they are only sent to Commons.</p>
      <p>Your browser also remembers your theme, motion and density choices in local storage, so pages look right before they load. Nothing else is stored in your browser.</p>
    </>,
  },
  {
    id: "keep", title: "How long we keep it",
    body: <>
      <ul>
        <li>The security log keeps 90 days of events.</li>
        <li>Files that were uploaded but never attached are removed by a daily clean-up.</li>
        <li>When you close your account, you have 30 days to change your mind. After that, your personal data is erased; what you wrote stays for your teammates, credited to &ldquo;Former member&rdquo;.</li>
      </ul>
    </>,
  },
  {
    id: "control", title: "Your choices",
    body: <>
      <p>From Settings you can:</p>
      <ul>
        <li>download everything about your account as a JSON file;</li>
        <li>see and sign out your sessions, and read your security log;</li>
        <li>choose which notifications and emails you get, or stop the digest entirely;</li>
        <li>change your email address, or close your account.</li>
      </ul>
    </>,
  },
  {
    id: "contact", title: "Contact",
    body: <p>Questions about your data: open an issue on <a href="https://github.com/Layconnn/collab-platform/issues">GitHub</a>, or for anything sensitive, report it privately as described on the <Link href="/security">Security</Link> page. If this notice changes in a way that matters, we will say so here and in the <Link href="/changelog">Changelog</Link>.</p>,
  },
];

export default function Privacy() {
  return <LegalPage kicker="Privacy" title="Privacy notice" updated="2026-11-30" sections={SECTIONS}
    intro={<p>Commons keeps as little about you as it can: who you are, what you write, and what keeps your account safe. This page says what that is, where it lives, and how to take it with you or delete it.</p>} />;
}
