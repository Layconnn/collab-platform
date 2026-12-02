"use client";

import { trpc } from "@/lib/trpc/api-client";

export function useWorkspaceList(enabled = true) {
  return trpc.workspace.listForUser.useQuery({
    cursor: undefined,
    take: 20,
  }, { enabled });
}

export function useWorkspaceSwitcherList(enabled = true) {
  return trpc.workspace.listForUser.useInfiniteQuery(
    { take: 20 },
    { getNextPageParam: (page) => page.nextCursor ?? undefined, enabled },
  );
}

export function useCreateWorkspace() {
  const utils = trpc.useUtils();
  return trpc.workspace.create.useMutation({
    onSuccess: () => utils.workspace.listForUser.invalidate(),
  });
}

// Workspace settings PRD, FR-2: the new name shows everywhere at once.
export function useUpdateWorkspace() {
  const utils = trpc.useUtils();
  return trpc.workspace.update.useMutation({
    onSuccess: async (result) => {
      await Promise.all([
        utils.workspace.getById.invalidate({ workspaceId: result.id }),
        utils.workspace.listForUser.invalidate(),
      ]);
    },
  });
}

// Workspace settings PRD, FR-6.
export function useDeleteWorkspace() {
  const utils = trpc.useUtils();
  return trpc.workspace.remove.useMutation({
    onSuccess: () => utils.workspace.listForUser.invalidate(),
  });
}

export function useWorkspaceDetail(workspaceId: string, enabled = true) {
  return trpc.workspace.getById.useQuery({ workspaceId }, { enabled: enabled && Boolean(workspaceId) });
}
