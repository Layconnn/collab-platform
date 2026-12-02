"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { MotionRoot } from "@/components/marketing/MotionRoot";
import { PublicThemeControl } from "@/components/theme/PublicThemeControl";
import { navbarNext, type NavbarState } from "@/lib/motion";

// The layout every landing page shares (landing pages and liquid glass PRD,
// FR-1 and FR-2): a navbar on liquid glass whose active page sits on a glass
// pill, that slides away while you scroll down and back when you scroll up
// (landing motion FRD, FR-11 to FR-13), a footer with every page, and a
// short content fade between pages.

export const MARKETING_LINKS = [
  { label: "Product", href: "/features" },
  { label: "Decisions", href: "/decisions" },
  { label: "Security", href: "/security" },
  { label: "Changelog", href: "/changelog" },
  { label: "Roadmap", href: "/roadmap" },
] as const;

const FOOTER = [
  { title: "Product", links: [...MARKETING_LINKS.map((link) => ({ label: link.label === "Product" ? "Features" : link.label, href: link.href }))] },
  { title: "Company", links: [{ label: "About", href: "/about" }, { label: "GitHub", href: "https://github.com/Layconnn/commons" }] },
  { title: "Legal", links: [{ label: "Terms", href: "/terms" }, { label: "Privacy", href: "/privacy" }] },
];

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
// useLayoutEffect warns during server rendering; the pill only matters in the browser.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function Brand() {
  // Named by its visible text plus a hidden "home", so voice control can say
  // "Commons" (WCAG 2.5.3).
  return <Link href="/" className="flex items-center gap-2.5 rounded-md text-[15px] font-semibold text-[var(--mk-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring">
    <span aria-hidden="true" className="grid size-8 place-items-center rounded-[9px] bg-[var(--mk-ink)] text-sm font-bold text-[var(--mk-bg)]">C</span>
    Commons<span className="sr-only"> home</span>
  </Link>;
}

// The active link's glass pill. It slides to the next link (transform and
// width) and stretches like liquid on the way (a keyed inner layer that
// replays a scale animation).
function NavLinks({ pathname }: { pathname: string }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const active = MARKETING_LINKS.findIndex((link) => isActive(pathname, link.href));

  useBrowserLayoutEffect(() => {
    // Measure the link's <li>: it is positioned, so the link's own offsetLeft
    // would be relative to it (always 0). Fonts change widths, so measure
    // again once they load.
    const place = () => {
      const target = active >= 0 ? listRef.current?.querySelectorAll<HTMLAnchorElement>("a")[active]?.parentElement : null;
      setPill(target ? { x: target.offsetLeft, w: target.offsetWidth } : null);
    };
    place();
    let live = true;
    document.fonts?.ready.then(() => { if (live) place(); });
    window.addEventListener("resize", place);
    return () => { live = false; window.removeEventListener("resize", place); };
  }, [active]);

  return <ul ref={listRef} className="relative m-0 hidden list-none items-center p-0 md:flex">
    {pill ? <li aria-hidden="true" data-testid="nav-pill" className="mk-pill absolute inset-y-0 left-0 z-0" style={{ transform: `translateX(${pill.x}px)`, width: pill.w }}>
      <span key={pathname} className="mk-pill-liquid glass block h-full rounded-full" />
    </li> : null}
    {MARKETING_LINKS.map((link) => {
      const on = isActive(pathname, link.href);
      return <li key={link.href} className="relative z-10">
        <Link href={link.href} aria-current={on ? "page" : undefined}
          className={`block rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${on ? "text-[var(--mk-ink)]" : "text-[var(--mk-muted)] hover:text-[var(--mk-ink)]"}`}>
          {link.label}
        </Link>
      </li>;
    })}
  </ul>;
}

function MobileMenu({ pathname, open, setOpen }: { pathname: string; open: boolean; setOpen: (open: boolean | ((open: boolean) => boolean)) => void }) {
  const [closedFor, setClosedFor] = useState(pathname);
  // Close after navigating.
  if (closedFor !== pathname) { setClosedFor(pathname); setOpen(false); }
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);
  return <div className="md:hidden">
    <button type="button" aria-expanded={open} aria-controls="mk-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((value) => !value)}
      className="glass grid size-10 place-items-center rounded-full text-[var(--mk-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">
      {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
    </button>
    {open ? <nav id="mk-menu" aria-label="Site menu" className="glass absolute inset-x-3 top-[calc(100%+8px)] rounded-3xl p-3">
      <ul className="m-0 grid list-none gap-1 p-0">
        {MARKETING_LINKS.map((link) => <li key={link.href}>
          <Link href={link.href} aria-current={isActive(pathname, link.href) ? "page" : undefined} className="block rounded-2xl px-4 py-3 text-[15px] font-medium text-[var(--mk-ink)] aria-[current=page]:bg-[var(--mk-line)]">{link.label}</Link>
        </li>)}
        <li className="mt-1 border-t border-[var(--mk-line)] pt-2"><Link href="/login" className="block rounded-2xl px-4 py-3 text-[15px] font-medium text-[var(--mk-ink)]">Sign in</Link></li>
      </ul>
    </nav> : null}
  </div>;
}

// Hides the navbar while scrolling down and shows it on the way back up.
// Reads the scroll position once per frame; the slide itself is CSS.
function useHideOnScroll(menuOpen: boolean) {
  const headerRef = useRef<HTMLElement>(null);
  const [state, setState] = useState<NavbarState>("shown");
  const focusInside = useRef(false);
  const menu = useRef(menuOpen);
  const previousY = useRef(0);

  useEffect(() => {
    menu.current = menuOpen;
  }, [menuOpen]);

  useEffect(() => {
    let frame = 0;
    previousY.current = window.scrollY;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setState((current) => navbarNext(current, { y, previousY: previousY.current, menuOpen: menu.current, focusInside: focusInside.current }));
      previousY.current = y;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const header = headerRef.current;
    const onFocusIn = () => { focusInside.current = true; setState("shown"); };
    const onFocusOut = (event: FocusEvent) => { if (!header?.contains(event.relatedTarget as Node | null)) focusInside.current = false; };
    window.addEventListener("scroll", onScroll, { passive: true });
    header?.addEventListener("focusin", onFocusIn);
    header?.addEventListener("focusout", onFocusOut);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      header?.removeEventListener("focusin", onFocusIn);
      header?.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return { headerRef, hidden: state === "hidden" && !menuOpen };
}

export function MarketingShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { headerRef, hidden } = useHideOnScroll(menuOpen);
  return <div className="mk-shell relative min-h-dvh min-w-0 overflow-x-clip bg-[var(--mk-bg)] text-[var(--mk-ink)]">
    <a href="#main-content" className="sr-only z-50 rounded bg-surface px-3 py-2 text-sm font-medium text-text-primary focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[1100px] overflow-hidden">
      <span className="mk-light -left-32 -top-40 size-[620px] bg-[radial-gradient(circle,var(--mk-light-1)_0%,transparent_70%)] opacity-55" />
      <span className="mk-light -right-32 top-28 size-[520px] bg-[radial-gradient(circle,var(--mk-light-2)_0%,transparent_70%)] opacity-40 [animation-duration:26s]" />
    </div>
    <header ref={headerRef} data-hidden={hidden ? "true" : "false"} className="mk-navbar sticky top-0 z-30 px-3 pt-3 sm:px-4 sm:pt-4">
      <div data-testid="navbar-bar" className="glass relative mx-auto flex max-w-[1180px] items-center gap-3 rounded-full py-1.5 pl-3 pr-1.5">
        <div className="mr-auto"><Brand /></div>
        <nav aria-label="Site"><NavLinks pathname={pathname} /></nav>
        <div className="flex items-center gap-1.5">
          <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm font-semibold text-[var(--mk-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:block">Sign in</Link>
          <Link href="/register" className="mk-press inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--mk-ink)] px-4 py-2 text-sm font-semibold text-[var(--mk-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">Get started<ArrowRight size={15} aria-hidden="true" className="hidden sm:block" /></Link>
          <MobileMenu pathname={pathname} open={menuOpen} setOpen={setMenuOpen} />
        </div>
      </div>
    </header>
    <main id="main-content" key={pathname} className="mk-page-enter relative">{children}</main>
    <MotionRoot pathname={pathname} />
    <footer className="relative mt-28 border-t border-[var(--mk-line)]">
      <div className="mx-auto grid max-w-[1180px] gap-8 px-5 py-12 sm:grid-cols-[1.4fr_repeat(3,1fr)] sm:px-8">
        <div className="col-span-full sm:col-span-1"><Brand /><p className="mt-3.5 max-w-[32ch] text-sm leading-6 text-[var(--mk-muted)]">Where a team&rsquo;s reasoning lives. Built in public, open source under the MIT license.</p></div>
        {FOOTER.map((column) => <nav key={column.title} aria-label={column.title}>
          <h2 className="m-0 mb-3 font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--mk-faint)]">{column.title}</h2>
          <ul className="m-0 list-none p-0">{column.links.map((link) => <li key={link.href}><Link href={link.href} className="block py-1.5 text-sm text-[var(--mk-muted)] hover:text-[var(--mk-ink)]">{link.label}</Link></li>)}</ul>
        </nav>)}
      </div>
      <p className="mx-auto max-w-[1180px] px-5 pb-8 text-[13px] text-[var(--mk-faint)] sm:px-8">© 2026 Commons · Lagos</p>
    </footer>
    <PublicThemeControl />
  </div>;
}
