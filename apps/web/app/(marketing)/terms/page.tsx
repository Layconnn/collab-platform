import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, type LegalSection } from "@/components/marketing/LegalPage";

export const metadata: Metadata = {
  title: "Terms | Commons",
  description: "The plain-language terms for using Commons while it is in early access.",
};

// Terms (landing pages PRD, FR-10): plain language, early access.
const SECTIONS: LegalSection[] = [
  {
    id: "early-access", title: "Early access",
    body: <>
      <p>Commons is in early access and free to use. Features may change, and things may sometimes break. We will tell you in the <Link href="/changelog">Changelog</Link> when something important changes.</p>
      <p>Commons is provided as it is, without guarantees of availability or fitness for a particular purpose. Keep your own copy of anything you cannot afford to lose; you can download your data at any time.</p>
    </>,
  },
  {
    id: "account", title: "Your account",
    body: <>
      <p>Give a real email address, keep your password to yourself, and turn on two-step sign-in if you can. You are responsible for what happens under your account.</p>
      <p>You can close your account at any time from Settings. You have 30 days to change your mind.</p>
    </>,
  },
  {
    id: "content", title: "Your content",
    body: <>
      <p>What you write and upload is yours. You let us store it, show it to the members of the workspaces you post in, and include it in their notifications, digests and exports, because that is what Commons does.</p>
      <p>Workspace owners and admins can manage their workspace: invite and remove members, and delete decisions within the rules of a replacement history.</p>
    </>,
  },
  {
    id: "use", title: "Fair use",
    body: <>
      <p>Do not use Commons to:</p>
      <ul>
        <li>break the law, or post content you have no right to share;</li>
        <li>harass people, or post malware or spam;</li>
        <li>get around rate limits, access controls or another person&rsquo;s account;</li>
        <li>overload the service on purpose.</li>
      </ul>
      <p>We may suspend accounts that do, and remove content that breaks these rules.</p>
    </>,
  },
  {
    id: "privacy", title: "Privacy",
    body: <p>How we handle your data is in the <Link href="/privacy">privacy notice</Link>.</p>,
  },
  {
    id: "changes", title: "Changes to these terms",
    body: <p>If we change these terms in a way that matters, we will update the date above and say so in the Changelog. Using Commons after that means you accept the new terms. Questions: open an issue on <a href="https://github.com/Layconnn/collab-platform/issues">GitHub</a>.</p>,
  },
];

export default function Terms() {
  return <LegalPage kicker="Terms" title="Terms of use" updated="2026-11-30" sections={SECTIONS}
    intro={<p>These are the rules for using Commons, written to be read. By creating an account you agree to them.</p>} />;
}
