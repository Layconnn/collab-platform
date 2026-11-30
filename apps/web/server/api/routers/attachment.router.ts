import { createUploadInputSchema, storageUsageInputSchema } from "@repo/validators/files";

import { execute } from "../../errors/app-error";
import { createRateLimitGuard } from "../../middleware/rateLimit";
import { attachmentService } from "../../services/files/attachment.service";
import { createTRPCRouter, protectedProcedure } from "../trpc";

function limited(routeKey: string, limit: number) {
  const guard = createRateLimitGuard({ routeKey, limit, windowSeconds: 60 });
  return protectedProcedure.use(async ({ ctx, next }) => {
    await guard(ctx.user.id, ctx.requestId);
    return next();
  });
}

export const attachmentRouter = createTRPCRouter({
  // Whether attaching is switched on (NFR-6); the composer hides it otherwise.
  config: protectedProcedure.query(() => attachmentService.config()),
  // Workspace settings PRD, FR-3 and FR-4.
  storageUsage: limited("attachment.storageUsage", 60).input(storageUsageInputSchema).query(({ ctx, input }) =>
    execute(() => attachmentService.storageUsage(ctx.user.id, input.workspaceId)),
  ),
  createUpload: limited("attachment.createUpload", 30).input(createUploadInputSchema).mutation(({ ctx, input }) =>
    execute(() => attachmentService.createUpload(ctx.user.id, input)),
  ),
});
