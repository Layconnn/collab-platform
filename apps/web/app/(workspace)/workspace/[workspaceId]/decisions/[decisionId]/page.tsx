"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";

import { editDecisionInputSchema } from "@repo/validators/decision";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/StateNotice";
import { DecisionReviews } from "@/components/decision/DecisionReviews";
import { SaveButton } from "@/components/common/SaveButton";
import { DeleteDecisionDialog } from "@/components/decision/DeleteDecisionDialog";
import { DecisionDate, DecisionStatus, decisionError } from "@/components/decision/decisionUI";
import { decisionDraftSchema, DecisionFields, optionalEdit, type DecisionDraft } from "@/components/decision/decisionFields";
import { ReplacementHistory } from "@/components/decision/ReplacementHistory";
import { AttachmentComposer } from "@/components/files/AttachmentComposer";
import { Attachments } from "@/components/files/Attachments";
import { uploadBlocker, useUploader } from "@/hooks/useAttachments";
import { SupersedeDecisionDialog } from "@/components/decision/SupersedeDecisionDialog";
import { useAuth } from "@/hooks/useAuth";
import { useDecisionActions, useDecisionDetail, useDecisionRevisions, useReplacementHistory } from "@/hooks/useDecision";
import { useDecisionReviews } from "@/hooks/useDecisionReviews";
import { useWorkspaceDetail } from "@/hooks/useWorkspace";
import { timeAgo } from "@/components/activity/RecentActivity";
import { Markdown } from "@/components/common/Markdown";
import { UserAvatar } from "@/components/common/UserAvatar";
import { TopBarActions } from "@/components/shell/TopBarActions";
import { Button } from "@/components/ui/Button";
import { SectionLabel, StatusPill } from "@/components/ui/Canopy";
import { dialogPanelClasses, dialogTitleClasses, overlayLabelClasses, scrimClasses } from "@/components/ui/overlay";

function RevisionHistory({ workspaceId, decisionId }: { workspaceId: string; decisionId: string }) {
  const revisions = useDecisionRevisions(workspaceId, decisionId);
  const denied = ["FORBIDDEN", "UNAUTHORIZED", "NOT_FOUND"].includes(revisions.error?.data?.code ?? "");
  if (denied) return <ErrorState title="Decision history unavailable" description="Access to this decision may have changed." />;
  const items = revisions.data?.pages.flatMap((page) => page.items) ?? [];
  return <section aria-labelledby="revision-heading" className="mt-8 border-t border-border-subtle pt-6">
    <h2 id="revision-heading" className="type-canopy-label m-0">Revision history</h2>
    <p className="mt-2 max-w-[62ch] text-sm leading-6 text-text-secondary">Each entry keeps the content recorded at that moment. Earlier reasoning stays visible.</p>
    {revisions.isLoading && !revisions.data ? <div className="py-6"><LoadingState label="Loading history..." /></div> : null}
    {revisions.error && !revisions.data ? <div className="py-6"><ErrorState title="Could not load history" onRetry={() => void revisions.refetch()} retrying={revisions.isFetching} /></div> : null}
    {revisions.error && revisions.data ? <div className="py-5"><ErrorState title={revisions.isFetchNextPageError ? "Could not load more history" : "Could not refresh history"} onRetry={() => void (revisions.isFetchNextPageError ? revisions.fetchNextPage() : revisions.refetch())} retrying={revisions.isFetching} /></div> : null}
    {!revisions.isLoading && !revisions.error && !items.length ? <div className="py-6"><EmptyState title="No revisions available" /></div> : null}
    {items.length ? <ol className="ml-1 mt-5 flex flex-col gap-4 border-l border-border-subtle pl-4">{items.map((revision, index) => <li key={revision.id} className="relative">
      <span aria-hidden="true" className={`absolute -left-[20.5px] top-1.5 size-[7px] rounded-full ring-[3px] ring-canvas ${index === 0 ? "bg-live" : "bg-border"}`} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h3 className="text-sm font-medium text-text-primary">{revision.action === "CREATE" ? "Proposal created" : revision.action === "EDIT" ? "Proposal edited" : revision.action === "FINALIZE" ? "Decision finalized" : revision.action === "SUPERSEDE" ? revision.status === "SUPERSEDED" ? "Decision superseded" : "Linked as replacement" : "Decision deleted"}</h3><span className="text-xs text-text-muted">Version {revision.version}</span></div>
      <p className="mt-1 text-xs text-text-muted">{revision.actorLabel} · <DecisionDate value={revision.createdAt} /></p>
      {revision.reason ? <p className="mt-3 whitespace-pre-wrap wrap-anywhere text-sm text-text-secondary">Reason: {revision.reason}</p> : null}
      {revision.overrideReason ? <p className="mt-3 whitespace-pre-wrap wrap-anywhere text-sm text-text-secondary">Finalized before the review rule was met. Reason: {revision.overrideReason}</p> : null}
      <details className="mt-1.5 text-sm"><summary className="inline-flex min-h-8 cursor-pointer items-center rounded-lg px-2 text-xs font-medium text-brand-link hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring">Recorded content</summary>
        <dl className="mt-2 space-y-3 rounded-xl border border-border-subtle bg-surface px-3.5 py-3 text-text-secondary"><div><dt className="font-semibold text-text-primary">Recorded status</dt><dd className="mt-1"><DecisionStatus status={revision.status} /></dd></div><div><dt className="font-semibold text-text-primary">Question</dt><dd className="whitespace-pre-wrap wrap-anywhere">{revision.question}</dd></div>{(["outcome", "rationale", "alternatives", "followUp"] as const).map((field) => <div key={field}><dt className="font-semibold text-text-primary">{{ outcome: "Outcome", rationale: "Rationale", alternatives: "Alternatives", followUp: "Follow-up" }[field]}</dt><dd className="whitespace-pre-wrap wrap-anywhere">{revision[field] || "Not recorded"}</dd></div>)}<div><dt className="font-semibold text-text-primary">Files</dt><dd className="wrap-anywhere">{revision.fileNames?.length ? revision.fileNames.join(", ") : "None"}</dd></div></dl>
      </details>
    </li>)}</ol> : null}
    {revisions.hasNextPage ? <Button variant="secondary" className="mt-4" disabled={revisions.isFetchingNextPage} onClick={() => void revisions.fetchNextPage()}>{revisions.isFetchingNextPage ? "Loading..." : "Load more history"}</Button> : null}
  </section>;
}

function DecisionContent({ workspaceId, decisionId }: { workspaceId: string; decisionId: string }) {
  const workspace = useWorkspaceDetail(workspaceId);
  const decision = useDecisionDetail(workspaceId, decisionId);
  const { user } = useAuth();
  const { edit, finalize } = useDecisionActions(workspaceId);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [superseding, setSuperseding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editVersion, setEditVersion] = useState<number | null>(null);
  const [overrideReason, setOverrideReason] = useState("");
  const editButton = useRef<HTMLButtonElement>(null);
  const finalizeButton = useRef<HTMLButtonElement>(null);
  const supersedeButton = useRef<HTMLButtonElement>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);
  const saving = useRef(false);
  const form = useForm<DecisionDraft>({ resolver: zodResolver(decisionDraftSchema), shouldFocusError: true });
  const uploader = useUploader(workspaceId);
  const [filesProblem, setFilesProblem] = useState<string | null>(null);
  useEffect(() => { if (confirming) confirmationRef.current?.focus(); }, [confirming]);
  const revisions = useDecisionRevisions(workspaceId, decisionId, Boolean(decision.data && !decision.error));
  const reviews = useDecisionReviews(workspaceId, decisionId, Boolean(decision.data && !decision.error));
  const reviewSummary = reviews.data?.summary;
  // Finalizing before the rule is met needs a recorded reason (decision reviews, FR-9).
  const needsOverride = Boolean(reviewSummary && !reviewSummary.met);
  const waitingFor = reviews.data?.reviews.filter((review) => review.state === "PENDING" || review.state === "OBJECTED").map((review) => review.reviewerLabel).join(", ") ?? "";
  const replacementHistory = useReplacementHistory(workspaceId, decisionId, Boolean(decision.data && !decision.error && decision.data.status !== "PROPOSED"));
  const allRevisions = revisions.data?.pages.flatMap((page) => page.items) ?? [];
  const finalization = allRevisions.find((revision) => revision.action === "FINALIZE");
  const denied = [workspace.error?.data?.code, decision.error?.data?.code, revisions.error?.data?.code, replacementHistory.error?.data?.code].some((code) => code === "FORBIDDEN" || code === "UNAUTHORIZED") || [revisions.error?.data?.code, replacementHistory.error?.data?.code].includes("NOT_FOUND");
  const actionAccessLost = [edit.error?.data?.code, finalize.error?.data?.code].some((code) => code === "FORBIDDEN" || code === "UNAUTHORIZED" || code === "NOT_FOUND");
  const missing = workspace.error?.data?.code === "NOT_FOUND" || decision.error?.data?.code === "NOT_FOUND" || Boolean(decision.data && decision.data.workspaceId !== workspaceId);
  const role = workspace.data?.viewerRole;
  const manager = role === "ADMIN" || role === "OWNER";
  const canEdit = Boolean(user && workspace.data && !workspace.error && decision.data?.status === "PROPOSED" && (manager || decision.data.createdById === user.id));
  const canFinalize = Boolean(user && workspace.data && !workspace.error && decision.data?.status === "PROPOSED" && manager);
  const canSupersede = Boolean(user && workspace.data && !workspace.error && decision.data?.status === "DECIDED" && manager);
  // Records in a replacement history stay; the server enforces the same rule.
  const linked = Boolean(decision.data?.previousDecision || decision.data?.supersession);
  const canDelete = Boolean(user && workspace.data && !workspace.error && decision.data && !linked && (manager || (decision.data.status === "PROPOSED" && decision.data.createdById === user.id)));

  // What this page last displayed, so a live deletion or loss of access can be
  // named instead of turning into a generic error.
  const [shown, setShown] = useState<{ question: string; workspaceName?: string } | null>(null);
  const displayed = Boolean(decision.data && !decision.isLoading && !denied && !actionAccessLost && !missing);
  if (displayed && decision.data && (shown?.question !== decision.data.question || (workspace.data?.name && shown?.workspaceName !== workspace.data.name))) {
    setShown({ question: decision.data.question, workspaceName: workspace.data?.name ?? shown?.workspaceName });
  }

  // Taken away while open, by a live update (live updates FR-16): say what
  // happened in place. Without access, nothing cached is shown again.
  if (shown && (denied || actionAccessLost || missing)) {
    // "Not found" after it was shown means deleted; only a refusal means the
    // member lost access.
    const lostAccess = [workspace.error, decision.error, revisions.error, replacementHistory.error, edit.error, finalize.error]
      .some((error) => error?.data?.code === "FORBIDDEN" || error?.data?.code === "UNAUTHORIZED");
    return <div className="max-w-[52rem] py-8">
      <div role="alert" className="rounded-xl border border-border-subtle bg-surface p-5">
        <p className="font-serif text-[1.375rem] text-text-primary">{lostAccess ? `You no longer have access to ${shown.workspaceName ?? "this workspace"}.` : "This decision was deleted."}</p>
        {lostAccess ? null : <p className="mt-1 text-sm text-text-secondary">&ldquo;{shown.question}&rdquo;</p>}
        <Link href={lostAccess ? "/workspace" : `/workspace/${workspaceId}/decisions`} className="mt-3 inline-flex min-h-10 items-center font-semibold text-brand-link hover:text-brand-link-hover">{lostAccess ? "Go to Home" : "Back to Decisions"}</Link>
      </div>
    </div>;
  }
  if (denied || actionAccessLost) return <div className="max-w-[52rem] space-y-4"><ErrorState title="Decision access restricted" description="You may no longer have access to this workspace's decisions." /><Link href="/workspace" className="font-semibold text-brand-link">All workspaces</Link></div>;
  if (decision.isLoading && !decision.data) return <div className="max-w-[52rem] py-8"><LoadingState label="Loading decision..." /></div>;
  if (missing || (!decision.data && !decision.isLoading)) return <div className="max-w-[52rem] space-y-4 py-8"><ErrorState title={missing ? "Decision unavailable" : "Could not load decision"} description={missing ? "This decision may have been removed or belongs to another workspace." : "Please try again."} onRetry={missing ? undefined : () => void decision.refetch()} retrying={decision.isFetching} /><Link href={`/workspace/${workspaceId}/decisions`} className="font-semibold text-brand-link">Back to decisions</Link></div>;
  if (!decision.data) return null;
  const record = decision.data;

  const startEdit = () => {
    edit.reset();
    form.reset({ question: record.question, outcome: record.outcome ?? "", rationale: record.rationale ?? "", alternatives: record.alternatives ?? "", followUp: record.followUp ?? "" });
    setEditVersion(record.version);
    uploader.reset(record.attachments);
    setFilesProblem(null);
    setEditing(true);
    requestAnimationFrame(() => form.setFocus("question"));
  };
  const stopEdit = () => { setEditing(false); edit.reset(); requestAnimationFrame(() => editButton.current?.focus()); };
  const onEdit = (event: FormEvent<HTMLFormElement>) => {
    if (saving.current || editVersion === null) { event.preventDefault(); return; }
    const problem = uploadBlocker(uploader);
    setFilesProblem(problem);
    if (problem) { event.preventDefault(); return; }
    saving.current = true;
    void form.handleSubmit(async (draft) => {
      const parsed = editDecisionInputSchema.safeParse({ workspaceId, decisionId, expectedVersion: editVersion, question: draft.question.trim(), outcome: optionalEdit(draft.outcome), rationale: optionalEdit(draft.rationale), alternatives: optionalEdit(draft.alternatives), followUp: optionalEdit(draft.followUp), attachmentIds: uploader.attachmentIds });
      if (!parsed.success) { saving.current = false; return; }
      try { await edit.mutateAsync(parsed.data); stopEdit(); } catch { /* Keep the draft and its base version. */ } finally { saving.current = false; }
    }, () => { saving.current = false; })(event);
  };
  const onFinalize = async () => {
    if (needsOverride && overrideReason.trim().length < 10) return;
    try { await finalize.mutateAsync({ workspaceId, decisionId, expectedVersion: record.version, ...(needsOverride ? { overrideReason: overrideReason.trim() } : {}) }); setConfirming(false); requestAnimationFrame(() => headingRef.current?.focus()); }
    catch { /* The error and refresh action stay in the confirmation. */ }
  };

  const pill = record.status === "PROPOSED" ? { tone: "proposal" as const, label: "Proposal" } : record.status === "DECIDED" ? { tone: "decided" as const, label: "Decided" } : { tone: "replaced" as const, label: "Replaced" };
  const files = record.attachments.length;

  return <div className="min-w-0 max-w-[60rem] pb-8">
    <TopBarActions>
      <SaveButton workspaceId={workspaceId} target={{ decisionId }} label="decision" />
      {!editing && canEdit ? <Button ref={editButton} variant="secondary" onClick={startEdit}>Edit proposal</Button> : null}
      {!editing && canFinalize ? <Button ref={finalizeButton} variant="primary" onClick={() => { finalize.reset(); setOverrideReason(""); setConfirming(true); }} disabled={!record.outcome?.trim() || !record.rationale?.trim()} title={!record.outcome?.trim() || !record.rationale?.trim() ? "Add an outcome and rationale before finalizing" : undefined}>Finalize decision</Button> : null}
      {canSupersede ? <Button ref={supersedeButton} variant="secondary" onClick={() => setSuperseding(true)}>Supersede decision</Button> : null}
      {!editing && canDelete ? <Button ref={deleteButton} variant="ghost" className="!text-danger" onClick={() => setDeleting(true)}>{record.status === "PROPOSED" ? "Delete proposal" : "Delete decision"}</Button> : null}
    </TopBarActions>

    <Link href={`/workspace/${workspaceId}/decisions`} className="mb-5 inline-flex min-h-9 items-center gap-2 text-sm font-medium text-brand-link hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring lg:hidden"><ArrowLeft size={16} aria-hidden="true" /> Back to decisions</Link>

    <article className="canopy-rise">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <StatusPill tone={pill.tone}>{pill.label}</StatusPill>
        {record.status === "DECIDED" ? <span className="text-xs font-medium text-success">Current decision</span> : null}
        <span className="type-canopy-label min-w-0 text-xs tracking-[0.06em]">
          Version {record.version} · from {record.sourceDiscussionId
            ? <Link href={`/workspace/${workspaceId}/discussions/${record.sourceDiscussionId}`} className="font-sans normal-case tracking-normal text-brand-link hover:underline">{record.sourceDiscussionTitle}</Link>
            : <span className="font-sans normal-case tracking-normal">{record.sourceDiscussionTitle} <span className="text-text-muted">(original discussion unavailable)</span></span>}
        </span>
      </div>
      <h1 ref={headingRef} tabIndex={-1} className="type-canopy-title mt-3 max-w-[22ch] text-[2.35rem] wrap-anywhere outline-none sm:text-[2.875rem]">{record.question}</h1>
      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] text-text-muted">
        <UserAvatar name={record.createdByLabel} className="size-[26px] text-[10px]" />
        <span className="font-medium text-text-primary">{record.createdByLabel}</span>
        <span aria-hidden="true">·</span>
        <span>proposed <time dateTime={new Date(record.createdAt).toISOString()} title={new Date(record.createdAt).toLocaleString()}>{timeAgo(record.createdAt)}</time></span>
        {files ? <><span aria-hidden="true">·</span><span>{files} {files === 1 ? "file" : "files"}</span></> : null}
      </div>
      {record.decidedAt ? <p className="mt-2 text-[0.8125rem] text-text-secondary">Finalized {finalization ? <>by <strong className="font-medium text-text-primary">{finalization.actorLabel}</strong> · </> : null}<DecisionDate value={record.decidedAt} />{!finalization && revisions.hasNextPage ? " · Load more history to see who finalized it" : !finalization && !revisions.isLoading && !revisions.error ? " · Finalizer unavailable" : null}</p> : null}
      {finalization?.overrideReason ? <p className="mt-3 whitespace-pre-wrap wrap-anywhere rounded-xl border-l-2 border-warning bg-surface-subtle px-3.5 py-2.5 text-sm text-text-secondary"><strong className="font-medium text-text-primary">Finalized before the review rule was met.</strong> {finalization.overrideReason}</p> : null}
      {record.previousDecision ? <p className="mt-3 text-sm text-text-secondary"><span className="text-text-muted">Replaces </span><Link href={`/workspace/${workspaceId}/decisions/${record.previousDecision.id}`} className="wrap-anywhere font-medium text-brand-link hover:underline">{record.previousDecision.question}</Link></p> : null}
      {record.supersession ? <div className="mt-5 rounded-2xl border border-border-subtle bg-status-replaced/50 px-5 py-4 text-sm leading-6 text-text-secondary">
        <p><span className="font-medium text-on-status-replaced">Replaced by </span>{record.replacementDecision ? <Link href={`/workspace/${workspaceId}/decisions/${record.replacementDecision.id}`} className="wrap-anywhere font-medium text-brand-link hover:underline">{record.replacementDecision.question}</Link> : "Replacement unavailable"}</p>
        <p className="mt-1.5 whitespace-pre-wrap wrap-anywhere"><span className="font-medium text-text-primary">Why: </span>{record.supersession.reason}</p>
        <p className="mt-1 text-xs text-text-muted">Authorized by {record.supersession.authorizedByLabel} · <DecisionDate value={record.supersession.createdAt} /></p>
      </div> : null}
      {decision.error && decision.data ? <p role="alert" className="mt-5 text-sm text-danger">This decision could not be refreshed. Check again before making changes.</p> : null}

      {editing && canEdit ? <form onSubmit={onEdit} noValidate className="mt-7 space-y-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-card sm:p-6">
        <div><h2 className="font-serif text-[1.5rem] text-text-primary">Edit proposal</h2><p className="mt-1 text-sm text-text-secondary">Changes create a new revision. Finalized content cannot be edited.</p></div>
        <AttachmentComposer uploader={uploader} disabled={edit.isPending}>
          <DecisionFields prefix="edit-decision" register={form.register} errors={form.formState.errors} disabled={edit.isPending} />
        </AttachmentComposer>
        {filesProblem ? <p role="alert" className="text-sm text-danger">{filesProblem}</p> : null}
        {edit.error ? <div role="alert" className="text-sm text-danger">{decisionError(edit.error, "Could not save changes. Your draft is still here.")}{edit.error.data?.code === "CONFLICT" ? <button type="button" onClick={() => void decision.refetch()} className="ml-2 font-semibold underline">Refresh latest version (then cancel to reopen the editor)</button> : null}</div> : null}
        <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-4"><Button type="submit" variant="primary" disabled={edit.isPending || form.formState.isSubmitting}>{edit.isPending ? "Saving..." : "Save revision"}</Button><Button variant="ghost" disabled={edit.isPending} onClick={stopEdit}>Cancel</Button></div>
      </form> : <>
        <div className="mt-7 rounded-2xl border border-callout-line bg-callout px-6 py-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-brand-link">{record.status === "PROPOSED" ? "Proposed outcome" : "Outcome"}</p>
          <div className="mt-2 text-[1.25rem] leading-snug text-text-primary">{record.outcome ? <Markdown text={record.outcome} /> : <span className="text-base text-text-muted">Not recorded yet.</span>}</div>
        </div>
        <div className={`mt-7 grid gap-7 ${record.alternatives ? "md:grid-cols-2" : ""}`}>
          <section aria-labelledby="rationale-heading"><SectionLabel as="h2" id="rationale-heading">Rationale</SectionLabel><div className="mt-2.5 leading-relaxed text-text-secondary">{record.rationale ? <Markdown text={record.rationale} /> : <span className="text-text-muted">Not recorded yet.</span>}</div></section>
          {record.alternatives ? <section aria-labelledby="alternatives-heading"><SectionLabel as="h2" id="alternatives-heading">Alternatives considered</SectionLabel><div className="mt-2.5 leading-relaxed text-text-secondary"><Markdown text={record.alternatives} /></div></section> : null}
        </div>
        {record.followUp ? <section aria-labelledby="follow-up-heading" className="mt-7"><SectionLabel as="h2" id="follow-up-heading">Follow-up notes</SectionLabel><div className="mt-2.5 leading-relaxed text-text-secondary"><Markdown text={record.followUp} /></div></section> : null}
        {files ? <section aria-labelledby="files-heading" className="mt-7"><SectionLabel as="h2" id="files-heading">Files · {files}</SectionLabel><Attachments attachments={record.attachments} /></section> : null}
      </>}
    </article>
    {superseding && canSupersede ? <SupersedeDecisionDialog workspaceId={workspaceId} oldDecision={{ id: record.id, question: record.question, version: record.version }} onClose={() => { setSuperseding(false); requestAnimationFrame(() => supersedeButton.current?.focus()); }} /> : null}
    {deleting && canDelete ? <DeleteDecisionDialog workspaceId={workspaceId} decision={{ id: record.id, question: record.question, version: record.version, status: record.status }} onClose={() => { setDeleting(false); requestAnimationFrame(() => deleteButton.current?.focus()); }} /> : null}
    {confirming && canFinalize ? <div className={`${scrimClasses} z-50 flex items-center justify-center p-4`} onKeyDown={(event) => {
      if (event.key === "Escape" && !finalize.isPending) { setConfirming(false); requestAnimationFrame(() => finalizeButton.current?.focus()); }
      if (event.key === "Tab" && confirmationRef.current) {
        const controls = Array.from(confirmationRef.current.querySelectorAll<HTMLElement>("button:not(:disabled), textarea"));
        const first = controls[0]; const last = controls[controls.length - 1];
        if (first && last && (event.shiftKey ? document.activeElement === first || document.activeElement === confirmationRef.current : document.activeElement === last || document.activeElement === confirmationRef.current)) {
          event.preventDefault(); (event.shiftKey ? last : first).focus();
        }
      }
    }}>
      <div ref={confirmationRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="finalize-title" aria-describedby="finalize-description" className={`${dialogPanelClasses} w-full max-w-lg !rounded-2xl p-5 sm:p-7`}>
        <p className={overlayLabelClasses}>Finalize</p>
        <h2 id="finalize-title" className={`${dialogTitleClasses} mt-1.5`}>Finalize this decision?</h2><p id="finalize-description" className="mt-3 text-sm leading-6 text-text-secondary">The outcome and rationale will become immutable. You can still read every earlier revision.</p>
        {!record.sourceDiscussionId ? <p className="mt-3 rounded-[10px] border-l-2 border-info bg-surface-subtle px-3 py-2 text-sm text-text-secondary">The supporting discussion is unavailable. Its title has been retained: {record.sourceDiscussionTitle}.</p> : null}
        {needsOverride && reviewSummary ? <div className="mt-4 space-y-2 rounded-xl border border-dashed border-attention/45 bg-attention-soft/40 px-3.5 py-3">
          <p className="text-sm text-text-primary"><strong>The review rule is not met.</strong> {reviewSummary.rule === "ALL" ? `Waiting for ${waitingFor}.` : `It needs ${reviewSummary.needed} ${reviewSummary.needed === 1 ? "approval" : "approvals"} and has ${reviewSummary.approved}.`}</p>
          <label htmlFor="override-reason" className="block text-sm font-medium text-text-primary">Why finalize anyway? This is shown on the decision.</label>
          <textarea id="override-reason" rows={3} maxLength={2000} value={overrideReason} onChange={(event) => setOverrideReason(event.target.value)} aria-describedby="override-help" className="w-full rounded-[10px] border border-control-border bg-surface px-3 py-2 text-sm text-text-primary focus-visible:border-focus-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring/25" />
          <p id="override-help" className="text-xs text-text-muted">At least 10 characters.</p>
        </div> : null}
        {finalize.error ? <div role="alert" className="mt-4 text-sm text-danger">{decisionError(finalize.error, "Finalization failed. Please try again.")}{finalize.error.data?.code === "CONFLICT" ? <button type="button" onClick={() => { setConfirming(false); void decision.refetch(); requestAnimationFrame(() => headingRef.current?.focus()); }} className="ml-2 font-semibold underline">Review latest version</button> : null}</div> : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="ghost" disabled={finalize.isPending} onClick={() => { setConfirming(false); requestAnimationFrame(() => finalizeButton.current?.focus()); }}>Cancel</Button><Button variant="primary" disabled={finalize.isPending || (needsOverride && overrideReason.trim().length < 10)} onClick={() => void onFinalize()}>{finalize.isPending ? "Finalizing..." : needsOverride ? "Finalize anyway" : "Confirm finalization"}</Button></div>
      </div>
    </div> : null}
    {record.status === "PROPOSED" || reviews.data?.reviews.length ? <DecisionReviews workspaceId={workspaceId} decisionId={decisionId} authorId={record.createdById} /> : null}
    <ReplacementHistory workspaceId={workspaceId} decisionId={decisionId} history={replacementHistory} />
    <RevisionHistory workspaceId={workspaceId} decisionId={decisionId} />
  </div>;
}

export default function DecisionDetailPage() {
  const { workspaceId, decisionId } = useParams<{ workspaceId: string; decisionId: string }>();
  return <DecisionContent key={`${workspaceId}:${decisionId}`} workspaceId={workspaceId} decisionId={decisionId} />;
}
