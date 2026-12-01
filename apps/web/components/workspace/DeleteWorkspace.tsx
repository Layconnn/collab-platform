"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { useDeleteWorkspace } from "@/hooks/useWorkspace";

// Workspace settings PRD, FR-6 and FR-7: only the owner sees this, and the
// workspace's exact name must be typed before it can be deleted.

const card = "rounded-2xl border border-danger/40 bg-surface p-5 shadow-card sm:p-6";

export function DeleteWorkspace({ workspaceId, name }: { workspaceId: string; name: string }) {
  const ids = { name: useId(), problem: useId(), hint: useId() };
  const router = useRouter();
  const remove = useDeleteWorkspace();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const matches = typed.trim() === name;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!matches || remove.isPending) return;
    remove.mutate({ workspaceId, confirmName: typed.trim() }, { onSuccess: () => router.replace("/workspace") });
  };
  const problem = remove.error
    ? remove.error.data?.code === "BAD_REQUEST" ? "Type the workspace's name exactly to delete it."
      : remove.error.data?.code === "FORBIDDEN" || remove.error.data?.code === "NOT_FOUND" ? "Only the owner can delete this workspace."
        : remove.error.data?.code === "TOO_MANY_REQUESTS" ? "Too many attempts. Wait a minute and try again."
          : "Could not delete the workspace. Try again."
    : null;

  return <div className={card}>
    <div className="flex flex-wrap items-start gap-4">
      <div className="min-w-0 flex-1 basis-72">
        <h3 className="m-0 text-[0.9375rem] font-semibold text-text-primary">Delete this workspace</h3>
        <p className="m-0 mt-1 max-w-[60ch] text-[0.8125rem] leading-6 text-text-muted">Its discussions, replies, decisions and files are deleted for everyone, and it can&rsquo;t be undone. Members are removed; their accounts stay.</p>
      </div>
      {!open ? <Button variant="secondary" onClick={() => setOpen(true)}>Delete workspace…</Button> : null}
    </div>
    {open ? <form onSubmit={submit} noValidate aria-label="Delete this workspace" className="mt-4 space-y-3 border-t border-border-subtle pt-4">
      <div>
        <label htmlFor={ids.name} className="text-sm font-medium text-text-primary">Type <strong className="font-semibold">{name}</strong> to confirm</label>
        <input id={ids.name} value={typed} onChange={(event) => { setTyped(event.target.value); remove.reset(); }} autoComplete="off" spellCheck={false}
          className="mt-1.5 min-h-10 w-full rounded-[10px] border border-control-border bg-surface px-3 text-sm text-text-primary !outline-none"
          aria-describedby={problem ? ids.problem : undefined} />
      </div>
      {problem ? <p id={ids.problem} role="alert" className="m-0 rounded-[10px] border-l-2 border-danger bg-surface-subtle px-3 py-2 text-sm text-danger">{problem}</p> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={() => { setOpen(false); setTyped(""); remove.reset(); }}>Cancel</Button>
        <Button type="submit" variant="danger" disabled={!matches || remove.isPending}>{remove.isPending ? "Deleting..." : "Delete workspace"}</Button>
      </div>
    </form> : null}
  </div>;
}
