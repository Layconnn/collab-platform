import { execute } from "../../errors/app-error";
import { liveToken } from "../../live/token";
import { createRateLimitGuard } from "../../middleware/rateLimit";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const tokenRateLimit = createRateLimitGuard({ routeKey: "live.token", limit: 30, windowSeconds: 60 });

// Live updates (live updates TDD): a subscribe-only token for the member's own
// channel and their workspaces' channels, or which local driver to use.
export const liveRouter = createTRPCRouter({
  token: protectedProcedure
    .use(async ({ ctx, next }) => {
      await tokenRateLimit(ctx.user.id, ctx.requestId);
      return next();
    })
    .query(({ ctx }) => execute(() => liveToken(ctx.user.id))),
});
