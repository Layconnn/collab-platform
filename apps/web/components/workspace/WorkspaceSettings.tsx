"use client";

import Link from "next/link";
import { useId, useState, type FormEvent, type ReactNode } from "react";

import { ErrorState, LoadingState } from "@/components/common/StateNotice";
import { DeleteWorkspace } from "@/components/workspace/DeleteWorkspace";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/Canopy";
import { useUpdateWorkspace, useWorkspaceDetail } from "@/hooks/useWorkspace";

// Workspace settings (workspace settings PRD, FR-1 and FR-2): every member
// can read them; admins and the owner change the name and address.

const field = "mt-1.5 min-h-10 w-full rounded-[10px] border border-control-border bg-surface px-3 text-sm text-text-primary !outline-none disabled:opacity-70";
const card = "rounded-2xl border border-border-subtle bg-surface p-5 shadow-card sm:p-6";
const notice = "rounded-[10px] border-l-2 px-3 py-2 text-sm";
const ROLE = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" } as const;
const SLUG = /^[a-z0-9-]{3,60}$/;

const dateOf = (value: Date | string) => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric" }).format(new Date(value));

export function WorkspaceSection({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return <section aria-labelledby={id} className="mt-8">
    <h2 id={id} className="type-canopy-label m-0">{title}</h2>
    {intro ? <p className="m-0 mt-1.5 max-w-[60ch] text-[0.8125rem] leading-6 text-text-muted">{intro}</p> : null}
    <div className="mt-3">{children}</div>
  </section>;
}

function GeneralForm({ workspace }: { workspace: { id: string; name: string; slug: string; viewerRole: keyof typeof ROLE } }) {
  const ids = { name: useId(), slug: useId(), problem: useId(), hint: useId() };
  const update = useUpdateWorkspace();
  const canEdit = workspace.viewerRole !== "MEMBER";
  const [name, setName] = useState(workspace.name);
  const [slug, setSlug] = useState(workspace.slug);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const changed = name.trim() !== workspace.name || slug.trim().toLowerCase() !== workspace.slug;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (update.isPending || !changed) return;
    const nextName = name.trim();
    const nextSlug = slug.trim().toLowerCase();
    if (nextName.length < 2 || nextName.length > 120) return setProblem("Use 2 to 120 characters for the name.");
    if (!SLUG.test(nextSlug)) return setProblem("Use 3 to 60 lowercase letters, numbers or hyphens for the address.");
    setProblem(null);
    setSaved(false);
    update.mutate({
      workspaceId: workspace.id,
      ...(nextName !== workspace.name ? { name: nextName } : {}),
      ...(nextSlug !== workspace.slug ? { slug: nextSlug } : {}),
    }, { onSuccess: (result) => { setName(result.name); setSlug(result.slug); setSaved(true); } });
  };

  const shown = problem ?? (update.error
    ? update.error.data?.code === "CONFLICT" ? "Another workspace uses that address. Try a different one."
      : update.error.data?.code === "FORBIDDEN" ? "Only admins and the owner can change these."
        : update.error.data?.code === "TOO_MANY_REQUESTS" ? "Too many changes. Wait a minute and try again."
          : "Could not save. Try again."
    : null);

  return <form onSubmit={submit} noValidate aria-label="Workspace name and address" className={`${card} space-y-4`}>
    <div>
      <label htmlFor={ids.name} className="text-sm font-medium text-text-primary">Name</label>
      <input id={ids.name} value={name} disabled={!canEdit} maxLength={120} onChange={(event) => { setName(event.target.value); setProblem(null); setSaved(false); }}
        className={field} aria-describedby={shown ? ids.problem : undefined} />
    </div>
    <div>
      <label htmlFor={ids.slug} className="text-sm font-medium text-text-primary">Address</label>
      <div className="mt-1.5 flex min-w-0 items-center rounded-[10px] border border-control-border bg-surface focus-within:border-focus-ring">
        <span aria-hidden="true" className="pl-3 font-mono text-sm text-text-muted">/</span>
        <input id={ids.slug} value={slug} disabled={!canEdit} maxLength={60} autoCapitalize="off" spellCheck={false}
          onChange={(event) => { setSlug(event.target.value); setProblem(null); setSaved(false); }}
          className="min-h-10 w-full min-w-0 rounded-[10px] bg-transparent pr-3 pl-0.5 font-mono text-sm text-text-primary !outline-none disabled:opacity-70"
          aria-describedby={[ids.hint, shown ? ids.problem : null].filter(Boolean).join(" ")} />
      </div>
      <p id={ids.hint} className="m-0 mt-1.5 text-xs text-text-muted">Lowercase letters, numbers and hyphens. Links to discussions and decisions keep working when it changes.</p>
    </div>
    {shown ? <p id={ids.problem} role="alert" className={`${notice} border-danger bg-surface-subtle text-danger`}>{shown}</p> : null}
    {saved && !shown ? <p role="status" className={`${notice} border-success bg-callout text-text-primary`}>Saved. Everyone in the workspace sees the change.</p> : null}
    {canEdit
      ? <div className="flex justify-end border-t border-border-subtle pt-4"><Button type="submit" variant="primary" disabled={update.isPending || !changed}>{update.isPending ? "Saving..." : "Save changes"}</Button></div>
      : <p className="m-0 border-t border-border-subtle pt-4 text-[0.8125rem] text-text-muted">Only admins and the owner can change the name and address.</p>}
  </form>;
}

export function WorkspaceSettings({ workspaceId, children }: { workspaceId: string; children?: ReactNode }) {
  const workspace = useWorkspaceDetail(workspaceId);
  if (!workspace.data) {
    return <div className="w-full min-w-0 pb-10">{workspace.error
      ? <ErrorState title="Workspace unavailable" description="This workspace is unavailable to your account." onRetry={() => void workspace.refetch()} retrying={workspace.isFetching} />
      : <LoadingState label="Loading workspace settings…" />}</div>;
  }
  const data = workspace.data;
  return <div className="w-full min-w-0 pb-10">
    <header className="canopy-rise border-b border-border-subtle pb-7">
      <p className="type-canopy-label m-0 text-xs tracking-[0.06em]">
        <Link href={`/workspace/${workspaceId}`} className="wrap-anywhere font-sans normal-case tracking-normal text-brand-link hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring">{data.name}</Link>
        {" · "}/{data.slug}
      </p>
      <h1 className="type-canopy-title mt-2 text-[2.35rem] sm:text-[2.875rem]">Settings</h1>
      <p className="mt-3 max-w-[60ch] text-[0.8125rem] leading-6 text-text-muted">The workspace&rsquo;s name and address, and how much file storage it uses.</p>
    </header>
    <div className="max-w-[48rem]">
      <WorkspaceSection id="general-title" title="General">
        <GeneralForm workspace={data} />
        <p className="m-0 mt-3 flex flex-wrap items-center gap-2 text-[0.8125rem] text-text-muted">
          Created {dateOf(data.createdAt)} · Your role <StatusPill tone={data.viewerRole === "OWNER" ? "decided" : "neutral"} className="!py-px text-[11px]">{ROLE[data.viewerRole]}</StatusPill>
        </p>
      </WorkspaceSection>
      {children}
      {data.viewerRole === "OWNER" ? <WorkspaceSection id="delete-title" title="Danger zone">
        <DeleteWorkspace workspaceId={workspaceId} name={data.name} />
      </WorkspaceSection> : null}
    </div>
  </div>;
}
