"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

import { readDraft } from "@/lib/live/drafts";

// An unsent draft shown after the page it belonged to went away (live
// updates FR-16): readable and copyable, never sendable.
export function KeptDraft({ storageKey }: { storageKey: string }) {
  const [draft] = useState(() => (typeof window === "undefined" ? "" : readDraft(storageKey)));
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  if (!draft) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  };

  return <section aria-labelledby="kept-draft-title" className="rounded-xl border border-border-subtle bg-surface p-4">
    <h2 id="kept-draft-title" className="text-sm font-semibold text-text-primary">Your unsent reply</h2>
    <p className="mt-1 text-xs text-text-muted">You can copy your draft. It can&rsquo;t be sent here any more.</p>
    <textarea readOnly value={draft} rows={Math.min(8, draft.split("\n").length + 1)} aria-label="Your unsent reply" className="mt-3 w-full resize-y rounded-lg border border-border bg-surface-subtle p-3 text-sm text-text-primary !outline-none focus:border-focus-ring" />
    <div className="mt-2 flex items-center gap-3">
      <button type="button" onClick={() => void copy()} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring"><Copy size={15} aria-hidden="true" />Copy draft</button>
      <span role="status" className="text-xs text-text-muted">{copied === "yes" ? "Copied." : copied === "no" ? "Select the text and copy it." : ""}</span>
    </div>
  </section>;
}
