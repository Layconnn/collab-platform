import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// Shared pieces of the landing pages (landing pages and liquid glass PRD):
// type styles, buttons, glass cards, tick lists and status chips.
export const display = "font-[family-name:var(--font-cormorant-display),Georgia,serif] font-semibold leading-[1.04] tracking-[-0.01em] [font-variant-numeric:lining-nums] text-balance";
export const h2 = `${display} text-[clamp(2.25rem,4.4vw,3.375rem)]`;
export const eyebrow = "inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[var(--mk-coral)] before:size-[7px] before:rounded-full before:bg-[var(--mk-coral)] before:content-['']";
export const label = "font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--mk-faint)]";
export const wrap = "mx-auto max-w-[1180px] px-5 sm:px-8";
export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";
export const primary = `mk-press inline-flex h-12 items-center gap-2 rounded-full bg-[var(--mk-ink)] px-5 text-[15px] font-semibold text-[var(--mk-bg)] ${focus}`;
export const secondary = `mk-press glass inline-flex h-12 items-center rounded-full px-5 text-[15px] font-semibold text-[var(--mk-ink)] ${focus}`;

// A glass card. `compact` drops the icon tile for dense two-column grids;
// `kicker` is a small coral label above the title (for "Next" items).
export function Card({ icon: Icon, title, kicker, compact = false, children }: { icon: LucideIcon; title: string; kicker?: string; compact?: boolean; children: ReactNode }) {
  if (compact) return <div data-glow className="mk-glow glass rounded-[20px] p-5">
    {kicker ? <span className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--mk-coral)]">{kicker}</span> : null}
    <h3 className={`${kicker ? "mt-2" : ""} mb-1.5 flex items-center gap-2 text-base font-semibold`}><Icon aria-hidden="true" size={17} strokeWidth={1.8} className="shrink-0 text-[var(--mk-accent)]" />{title}</h3>
    <p className="text-[15px] leading-relaxed text-[var(--mk-muted)]">{children}</p>
  </div>;
  return <div data-glow className="mk-glow glass rounded-[22px] p-6">
    <span aria-hidden="true" className="grid size-[42px] place-items-center rounded-xl border border-[color-mix(in_srgb,var(--mk-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--mk-accent)_10%,transparent)] text-[var(--mk-accent)]"><Icon size={20} strokeWidth={1.8} /></span>
    <h3 className="mb-1.5 mt-3.5 text-lg font-semibold">{title}</h3>
    <p className="text-[15px] leading-relaxed text-[var(--mk-muted)]">{children}</p>
  </div>;
}

export function Ticks({ items }: { items: string[] }) {
  return <ul className="mt-5 grid gap-2.5 text-[15px] text-[var(--mk-muted)]">
    {items.map((item) => <li key={item} className="flex gap-2.5"><span aria-hidden="true" className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--mk-accent)_16%,transparent)] text-[var(--mk-accent)]"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 12 4 4 8-8" /></svg></span>{item}</li>)}
  </ul>;
}

export function Chip({ dot, children, className = "" }: { dot: string; children: ReactNode; className?: string }) {
  return <div className={`glass items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium ${className}`}><span aria-hidden="true" className="size-2 rounded-full" style={{ background: dot }} />{children}</div>;
}
