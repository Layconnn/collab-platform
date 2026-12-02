"use client";

import { useLiveStatus } from "@/components/live/LiveProvider";
import { trpc } from "@/lib/trpc/api-client";

// While live updates are on, new notifications arrive as notices (live
// updates FR-8); polling every minute is only the fallback.
const useFallbackPolling = () => (useLiveStatus() === "live" ? false : 60_000);

export function useNotificationsFeed(enabled = true) {
  const poll = useFallbackPolling();
  return trpc.notification.listForUser.useInfiniteQuery(
    { take: 20, unreadOnly: false },
    {
      enabled,
      getNextPageParam: (page) => page.nextCursor ?? undefined,
      staleTime: 0,
      refetchOnWindowFocus: true,
      refetchInterval: enabled ? poll : false,
    },
  );
}

export function useUnreadNotifications() {
  const poll = useFallbackPolling();
  return trpc.notification.listForUser.useQuery(
    { take: 20, unreadOnly: true },
    { staleTime: 0, refetchInterval: poll, refetchOnWindowFocus: true },
  );
}

export function useNotificationActions() {
  const utils = trpc.useUtils();
  const refresh = () => utils.notification.listForUser.invalidate();
  const markAsRead = trpc.notification.markAsRead.useMutation({
    onSuccess: refresh,
  });
  const markAllAsRead = trpc.notification.markAllAsRead.useMutation({
    onSuccess: refresh,
  });

  return { markAsRead, markAllAsRead };
}
