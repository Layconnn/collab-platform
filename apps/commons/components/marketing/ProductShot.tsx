import Image from "next/image";

// A real screenshot of Commons in a glass frame (landing pages PRD, FR-4).
// Both themes ship; CSS shows the one matching data-theme, and the hidden one
// leaves the accessibility tree with display: none. The outer layer drifts
// with scroll and the frame tilts toward the pointer (landing motion FRD,
// FR-4, FR-5); they are separate layers so the two transforms never meet.
export function ProductShot({ name, alt, eager = false }: { name: "home" | "decision" | "discussion" | "replaced" | "revisions" | "search" | "history" | "sessions"; alt: string; eager?: boolean }) {
  const image = "block h-auto w-full rounded-[14px] border border-[var(--mk-line)]";
  const loading = eager ? "eager" : "lazy";
  const sizes = "(min-width: 1180px) 1116px, 100vw";
  return <div className="mk-parallax"><div data-tilt className="mk-tilt glass rounded-[22px] p-1.5 sm:p-2.5">
    <Image src={`/landing/${name}-light.png`} alt={alt} width={1440} height={900} sizes={sizes} loading={loading} className={`mk-only-light ${image}`} />
    <Image src={`/landing/${name}-dark.png`} alt={alt} width={1440} height={900} sizes={sizes} loading={loading} className={`mk-only-dark ${image}`} />
  </div></div>;
}
