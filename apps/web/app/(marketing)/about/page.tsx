import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { display, eyebrow, h2, label, primary, secondary, wrap } from "@/components/marketing/landing";

export const metadata: Metadata = {
  title: "About | Commons",
  description: "Why Commons exists, what it values, and how it is built: in public, for small software teams.",
};

// About (landing pages PRD, FR-10). Values and limits come from
// documentation/PRODUCT-commons.md.
const VALUES = [
  { title: "Context over volume", body: "A decision is only useful with the discussion and the reasons behind it, so Commons keeps them linked." },
  { title: "History is never rewritten", body: "Decisions change by being replaced, and every earlier version stays readable." },
  { title: "Safe by default", body: "Every read and write is checked against workspace membership on the server; hiding a button is never the only protection." },
  { title: "Honest claims", body: "We describe a feature as working only after it is tested and seen working, and we do not claim scale we have not measured." },
];

const NOT = [
  "A general-purpose Notion or GitHub clone: features are added when they help a team remember why.",
  "A real-time chat tool, for now. Quick talk comes later, in Horizon 3.",
  "Something to pay for, yet. Commons is free while it is in early access.",
];

export default function About() {
  return <>
    <section className={`${wrap} pt-16 sm:pt-20`}>
      <span className={eyebrow}>About</span>
      <h1 className={`${display} mt-5 max-w-[15ch] text-[clamp(3rem,7vw,5.5rem)]`}>Commons <span className="text-[var(--mk-coral)]">remembers why.</span></h1>
      <div className="mt-6 grid max-w-[62ch] gap-4 text-[17px] leading-relaxed text-[var(--mk-muted)] sm:text-[19px]">
        <p>Small software teams lose the reasoning behind their decisions across chat, issues, documents and long threads. Six months later, nobody remembers why the queue runs where it does, or which option almost won.</p>
        <p>Commons keeps the discussion, the decision it produced, the alternatives that were turned down, and every later change, in one place, so a newcomer or a returning teammate can understand why things are the way they are.</p>
      </div>
    </section>

    <section aria-labelledby="values-title" className={`${wrap} mt-24 sm:mt-28`}>
      <span className={label}>What we value</span>
      <h2 id="values-title" className={`${h2} mt-3.5`}>Four rules we build by.</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {VALUES.map((value) => <div key={value.title} className="glass rounded-[22px] p-6">
          <h3 className="text-lg font-semibold">{value.title}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--mk-muted)]">{value.body}</p>
        </div>)}
      </div>
    </section>

    <section aria-labelledby="public-title" className={`${wrap} mt-24 grid gap-8 sm:mt-28 lg:grid-cols-2 lg:gap-14`}>
      <div>
        <span className={label}>How it is built</span>
        <h2 id="public-title" className={`${h2} mt-3.5`}>In public, from Lagos.</h2>
        <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-[var(--mk-muted)]">Commons is built by an independent engineer, in the open. Every change starts as a GitHub issue and lands through a reviewed, tested pull request. The code is open source under the MIT license: read it, run it, build on it.</p>
        <a href="https://github.com/Layconnn/collab-platform" className={`${secondary} mt-6`}>Read the code on GitHub</a>
      </div>
      <div>
        <span className={label}>What Commons is not</span>
        <ul className="mt-4 grid gap-3">
          {NOT.map((item) => <li key={item} className="border-l-2 border-[var(--mk-line)] pl-4 text-[15px] leading-relaxed text-[var(--mk-muted)]">{item}</li>)}
        </ul>
      </div>
    </section>

    <section className={`${wrap} mt-24 flex flex-wrap gap-3 sm:mt-28`}>
      <Link href="/register" className={primary}>Get started free<ArrowRight size={17} aria-hidden="true" /></Link>
      <Link href="/roadmap" className={secondary}>See the roadmap</Link>
    </section>
  </>;
}
