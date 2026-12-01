"use client";

import { useParams } from "next/navigation";

import { WorkspaceSection, WorkspaceSettings } from "@/components/workspace/WorkspaceSettings";
import { WorkspaceStorage } from "@/components/workspace/WorkspaceStorage";

export default function WorkspaceSettingsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  return <WorkspaceSettings workspaceId={workspaceId}>
    <WorkspaceSection id="storage-title" title="Storage" intro="Files attached to discussions, replies and decisions, and uploads in progress. Each workspace can store 1 GB.">
      <WorkspaceStorage workspaceId={workspaceId} />
    </WorkspaceSection>
  </WorkspaceSettings>;
}
