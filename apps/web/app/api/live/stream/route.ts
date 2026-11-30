import { redis } from "../../../../server/cache/redis";
import { env } from "../../../../server/env";
import { LOCAL_PREFIX } from "../../../../server/live/drivers";
import { liveChannelsFor } from "../../../../server/live/token";
import { resolveAuthenticatedUser } from "../../../../server/middleware/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// The local live-updates transport (live updates TDD, "Drivers"): a stream of
// the signed-in member's notices from Redis pub/sub. Only for development and
// CI (LIVE_DRIVER=local); production uses Ably and this route answers 404.
const HEARTBEAT_MS = 20_000;

export async function GET(request: Request): Promise<Response> {
  if (env.LIVE_DRIVER !== "local") return new Response("Not found", { status: 404 });
  const user = await resolveAuthenticatedUser(request.headers);
  if (!user) return new Response("Sign in first", { status: 401 });

  const channels = (await liveChannelsFor(user.id)).map((channel) => `${LOCAL_PREFIX}${channel}`);
  const revokeChannel = `${LOCAL_PREFIX}revoke`;
  const subscriber = redis.duplicate();
  const encoder = new TextEncoder();
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const close = () => {
        clearInterval(heartbeat);
        subscriber.quit().catch(() => undefined);
        try { controller.close(); } catch { /* already closed */ }
      };
      subscriber.on("message", (channel: string, message: string) => {
        // Losing access ends the stream; the browser reconnects with fewer channels.
        if (channel === revokeChannel) {
          if (message === user.id) close();
          return;
        }
        controller.enqueue(encoder.encode(`data: ${message}\n\n`));
      });
      await subscriber.subscribe(...channels, revokeChannel);
      controller.enqueue(encoder.encode(": connected\n\n"));
      heartbeat = setInterval(() => controller.enqueue(encoder.encode(": ping\n\n")), HEARTBEAT_MS);
      request.signal.addEventListener("abort", close);
    },
    cancel() {
      clearInterval(heartbeat);
      subscriber.quit().catch(() => undefined);
    },
  });

  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive", "x-accel-buffering": "no" } });
}
