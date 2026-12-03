import { TRPCError } from "@trpc/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { env } from "../env";
import { recordMissingClientAddress, recordRateLimitHit } from "../observability/security-events";

// Sliding windows in Upstash Redis (issue 304). Each check is one atomic
// script, so a counter can't be left without an expiry, and a burst across a
// window boundary can't double the limit.

type RateLimitOptions = {
  routeKey: string;
  limit: number;
  windowSeconds: number;
};

type RateLimitStore = {
  limit: (options: RateLimitOptions, identifier: string) => Promise<{ success: boolean }>;
};

// The address-keyed guards' key when a request carries no client address.
export const UNKNOWN_CLIENT = "unknown";

let upstash: Redis | null = null;

function upstashRedis(): Redis {
  if (upstash) return upstash;
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error("Rate limits need UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.");
  }
  upstash = new Redis({ url, token });
  return upstash;
}

// Callers over their limit are remembered here until their window resets, so
// a blocked caller costs no Redis command. Keys include the route's prefix.
const blocked = new Map<string, number>();
const limiters = new Map<string, Ratelimit>();

const upstashRateLimitStore: RateLimitStore = {
  limit(options, identifier) {
    const name = `${options.routeKey}:${options.limit}:${options.windowSeconds}`;
    let limiter = limiters.get(name);
    if (!limiter) {
      limiter = new Ratelimit({
        redis: upstashRedis(),
        limiter: Ratelimit.slidingWindow(options.limit, `${options.windowSeconds} s`),
        prefix: `ratelimit:${options.routeKey}`,
        ephemeralCache: blocked,
      });
      limiters.set(name, limiter);
    }
    return limiter.limit(identifier);
  },
};

let defaultStore: RateLimitStore = upstashRateLimitStore;

// Tests swap the store behind every guard at once; null restores Upstash.
export function setRateLimitStore(store: RateLimitStore | null): void {
  defaultStore = store ?? upstashRateLimitStore;
}

async function enforce(
  options: RateLimitOptions,
  store: RateLimitStore | undefined,
  identifier: string,
  subject: string,
  requestId: string,
): Promise<void> {
  const { success } = await (store ?? defaultStore).limit(options, identifier);
  if (success) return;

  await recordRateLimitHit({
    requestId,
    userId: subject,
    routeKey: options.routeKey,
    limit: options.limit,
    timestamp: new Date().toISOString(),
  });
  throw new TRPCError({
    code: "TOO_MANY_REQUESTS",
    message: `Rate limit exceeded for ${options.routeKey}.`,
  });
}

export function createRateLimitGuard(
  options: RateLimitOptions,
  store?: RateLimitStore,
) {
  return (userId: string, requestId: string): Promise<void> =>
    enforce(options, store, `user:${userId}`, userId, requestId);
}

export function createRateLimitGuardByKey(
  options: RateLimitOptions,
  store?: RateLimitStore,
) {
  return async (subjectKey: string, requestId: string): Promise<void> => {
    if (subjectKey === UNKNOWN_CLIENT) {
      await recordMissingClientAddress({ requestId, routeKey: options.routeKey, timestamp: new Date().toISOString() });
    }
    await enforce(options, store, `key:${subjectKey}`, subjectKey, requestId);
  };
}

export type { RateLimitStore, RateLimitOptions };
