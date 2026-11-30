import { prisma } from "../db/prisma";
import { emitLive } from "./publish";

// Personal changes by mutation name (live updates TDD, FR-13): a member's own
// settings show in their other tabs, and their name and photo wherever their
// teammates see them. Sessions and the security log emit from
// recordSecurityEvent instead.
const PROFILE_MUTATIONS = new Set(["profile.update", "profile.changeUsername", "profile.setPhoto", "profile.removePhoto"]);

export async function emitPersonalChange(path: string, userId: string) {
  // "preferences.visit" only remembers the last workspace opened: no notice.
  if ((path.startsWith("preferences.") && path !== "preferences.visit") || path.startsWith("digest.")) {
    emitLive({ k: "preferences.changed", u: userId, by: userId });
    return;
  }
  if (PROFILE_MUTATIONS.has(path)) {
    emitLive({ k: "profile.changed", u: userId, by: userId });
    const memberships = await prisma.workspaceMember.findMany({ where: { userId }, select: { workspaceId: true } });
    for (const { workspaceId } of memberships) emitLive({ k: "profile.changed", w: workspaceId, by: userId });
  }
}
