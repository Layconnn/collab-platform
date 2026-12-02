"use client";

import Link from "next/link";

import { ErrorState, LoadingState } from "@/components/common/StateNotice";
import { formatBytes } from "@/hooks/useAttachments";
import { trpc } from "@/lib/trpc/api-client";
import { STORAGE_WARNING_SHARE } from "@repo/validators/files";

// Storage use (workspace settings PRD, FR-3 to FR-5): what counts against the
// workspace's 1 GB, by kind of file, and the largest files.

const SWATCH: Record<string, string> = {
  images: "bg-brand-action",
  pdfs: "bg-attention",
  documents: "bg-info",
  other: "bg-text-muted",
};
const PLACE = { discussion: "Discussion", reply: "Reply in", decision: "Decision" } as const;
const card = "rounded-2xl border border-border-subtle bg-surface p-5 shadow-card sm:p-6";
const dateOf = (value: Date | string) => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
const gb = (bytes: number) => `${Math.round(bytes / (1024 * 1024 * 1024))} GB`;

export function WorkspaceStorage({ workspaceId }: { workspaceId: string }) {
  const usage = trpc.attachment.storageUsage.useQuery({ workspaceId });
  if (!usage.data) {
    return usage.error
      ? <ErrorState title="Could not load storage use" description="Please try again in a moment." onRetry={() => void usage.refetch()} retrying={usage.isFetching} />
      : <LoadingState label="Loading storage use…" />;
  }
  const { usedBytes, limitBytes, kinds, largest } = usage.data;
  const share = usedBytes / limitBytes;
  const percent = usedBytes === 0 ? 0 : Math.max(1, Math.round(share * 100));
  const left = Math.max(0, limitBytes - usedBytes);

  return <div className="space-y-4">
    <div className={card}>
      <p className="m-0 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[1.0625rem] font-semibold text-text-primary tabular-nums">{formatBytes(usedBytes)} <span className="font-normal text-text-muted">of {gb(limitBytes)} used</span></span>
        <span className="text-sm text-text-muted tabular-nums">{percent}%</span>
      </p>
      <div role="img" aria-label={`${formatBytes(usedBytes)} of ${gb(limitBytes)} used: ${kinds.filter((k) => k.bytes).map((k) => `${k.label} ${formatBytes(k.bytes)}`).join(", ") || "no files yet"}`}
        className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-surface-subtle">
        {kinds.filter((k) => k.bytes > 0).map((k) => <span key={k.kind} className={`${SWATCH[k.kind]} h-full`} style={{ width: `${Math.max(0.6, (k.bytes / limitBytes) * 100)}%` }} />)}
      </div>
      <ul aria-label="Storage by kind of file" className="m-0 mt-4 grid list-none gap-x-6 gap-y-2 p-0 sm:grid-cols-2">
        {kinds.map((k) => <li key={k.kind} className="flex min-w-0 items-center gap-2.5 text-sm">
          <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${SWATCH[k.kind]}`} />
          <span className="min-w-0 flex-1 text-text-primary">{k.label}</span>
          <span className="text-text-muted tabular-nums">{formatBytes(k.bytes)} · {k.count} {k.count === 1 ? "file" : "files"}</span>
        </li>)}
      </ul>
      {share >= STORAGE_WARNING_SHARE ? <p role="status" className="m-0 mt-4 rounded-[10px] border-l-2 border-attention bg-surface-subtle px-3 py-2 text-sm text-text-primary">
        {formatBytes(left)} left. When it runs out, new files can&rsquo;t be attached; removing files from posts frees space.
      </p> : null}
    </div>

    <div className={card}>
      <h3 className="m-0 text-[0.9375rem] font-semibold text-text-primary">Largest files</h3>
      {largest.length ? <ol aria-label="Largest files" className="m-0 mt-3 list-none p-0">
        {largest.map((file) => <li key={file.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 border-t border-border-subtle py-3 first:border-t-0 first:pt-0">
          <span className="min-w-0 flex-1 basis-56 truncate text-sm font-medium text-text-primary" title={file.fileName}>{file.fileName}</span>
          <span className="text-sm text-text-primary tabular-nums">{formatBytes(file.size)}</span>
          <span className="w-full text-[0.8125rem] text-text-muted">
            {file.place
              ? <>{PLACE[file.place.kind]} <Link href={file.place.href} className="text-brand-link underline underline-offset-2 hover:decoration-2">{file.place.title}</Link> · </>
              : null}
            {file.uploader} · {dateOf(file.uploadedAt)}
          </span>
        </li>)}
      </ol> : <p className="m-0 mt-2 text-sm text-text-muted">No files yet. Files attached to discussions, replies and decisions count here.</p>}
    </div>
  </div>;
}
