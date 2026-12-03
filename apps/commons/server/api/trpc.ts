import { initTRPC, TRPCError } from "@trpc/server";
import { ipAddress } from "@vercel/functions";
import superjson from "superjson";

import { toTRPCError } from "../errors/app-error";
import {
  isCookieAuth,
  resolveAuthenticatedUser,
  resolveRequestId,
  signAccessToken,
  trackAuthFailure,
} from "../middleware/auth";
import { requireCsrfToken } from "../middleware/csrf";
import { buildAccessTokenCookie } from "../utils/auth-cookies";
import { sessionService } from "../services/session.service";
import { emitPersonalChange } from "../live/personal";
import { withLiveChanges } from "../live/publish";

export type RequestUser = {
  id: string;
  // The signed-in session, when the request carries one (settings PRD, FR-9).
  sessionId?: string;
};

export type TRPCContext = {
  user: RequestUser | null;
  requestId: string;
  headers: Headers;
  requestMethod: string | null;
  ip: string | null;
  responseHeaders: Headers;
};

// On Vercel, its edge sets the caller's address and replaces anything the
// caller sent. Elsewhere (local runs, CI) the forwarding headers are all there is.
export function resolveClientIp(headers: Headers): string | null {
  if (process.env.VERCEL) return ipAddress(headers) ?? null;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? null;
  }

  const realIp = headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }

  return null;
}

export async function createTRPCContext(opts: {
  headers: Headers;
  request: Request;
}): Promise<TRPCContext> {
  const requestId = resolveRequestId(opts.headers);
  const authenticated = await resolveAuthenticatedUser(opts.headers);
  const responseHeaders = new Headers();

  // The session cookie authenticated a request whose access token was missing or
  // stale: issue a fresh access token so later requests skip the fallback.
  if (authenticated?.via === "session" && authenticated.sessionId) {
    responseHeaders.append(
      "set-cookie",
      buildAccessTokenCookie(signAccessToken(authenticated.id, authenticated.sessionId)),
    );
  }

  // Last active for Settings > Sessions, at most every 10 minutes.
  if (authenticated?.sessionId) {
    await sessionService.touch(authenticated.id, authenticated.sessionId, opts.headers).catch(() => undefined);
  }

  return {
    user: authenticated ? { id: authenticated.id, sessionId: authenticated.sessionId } : null,
    requestId,
    headers: opts.headers,
    requestMethod: opts.request.method,
    ip: resolveClientIp(opts.headers),
    responseHeaders,
  };
}

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
});

// Live updates (live updates TDD, FR-1): a mutation's change notices are
// published only if the mutation succeeded, so rolled-back work stays silent.
const liveChanges = t.middleware(({ type, path, ctx, next }) => {
  if (type !== "mutation") return next();
  return withLiveChanges(async () => {
    const result = await next();
    if (result.ok && ctx.user) await emitPersonalChange(path, ctx.user.id);
    return result;
  }, (result) => result.ok);
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure.use(liveChanges);
export const protectedProcedure = publicProcedure.use(async ({ ctx, next }) => {
  if (!ctx.user) {
    await trackAuthFailure(ctx.requestId, undefined, "missing_or_invalid_auth_credentials");
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required.",
    });
  }

  if (isCookieAuth(ctx.headers)) {
    try {
      requireCsrfToken(ctx.headers, ctx.requestMethod);
    } catch (error) {
      throw toTRPCError(error);
    }
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});
