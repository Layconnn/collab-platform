"use client";

import { useParams } from "next/navigation";

import { WorkspaceSettings } from "@/components/workspace/WorkspaceSettings";

export default function WorkspaceSettingsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  return <WorkspaceSettings workspaceId={workspaceId} />;
}
