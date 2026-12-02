import { userChannel, workspaceChannel } from "@repo/validators/live";

import { prisma } from "../db/prisma";
import { env } from "../env";
import { signAblyTokenRequest, type AblyTokenRequest } from "./drivers";

// The channels a member may listen to: their own, and each workspace they
// belong to right now (live updates TDD, "Tokens and permissions"; NFR-7).
export async function liveChannelsFor(userId: string): Promise<string[]> {
  const memberships = await prisma.workspaceMember.findMany({ where: { userId }, select: { workspaceId: true }, orderBy: { workspaceId: "asc" } });
  return [userChannel(userId), ...memberships.map((membership) => workspaceChannel(membership.workspaceId))];
}

export type LiveTokenResult =
  | { driver: "ably"; tokenRequest: AblyTokenRequest; channels: string[] }
  | { driver: "local"; channels: string[] }
  | { driver: "off" };

export async function liveToken(userId: string): Promise<LiveTokenResult> {
  if (env.LIVE_DRIVER === "ably" && env.ABLY_API_KEY) {
    const channels = await liveChannelsFor(userId);
    return { driver: "ably", tokenRequest: signAblyTokenRequest(userId, channels), channels };
  }
  if (env.LIVE_DRIVER === "local") return { driver: "local", channels: await liveChannelsFor(userId) };
  return { driver: "off" };
}
