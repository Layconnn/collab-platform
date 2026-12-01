"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { liveNoticeSchema, type LiveNotice } from "@repo/validators/live";

import { affects } from "@/lib/live/rules";
import { trpc } from "@/lib/trpc/api-client";

// Live updates in the browser (live updates TDD, "Client"; FR-2, FR-17 to
// FR-19). One connection per tab, to the member's own channel and their
// workspaces' channels. A notice marks the queries it affects as stale; the
// ones on screen refetch through the usual checked queries. Hidden tabs
// disconnect after a minute and catch up when shown again.

export type LiveStatus = "off" | "connecting" | "live" | "offline" | "reconnecting" | "paused";

// Something new to tell screen-reader users about (FR-20).
export type Arrival = { group: "reply" | "notification"; from: string };

type LiveContextValue = {
  status: LiveStatus;
  subscribe: (listener: (notice: LiveNotice) => void) => () => void;
  announce: (arrival: Arrival) => void;
};

const LiveContext = createContext<LiveContextValue>({ status: "off", subscribe: () => () => undefined, announce: () => undefined });

export const useLiveStatus = () => useContext(LiveContext).status;
export const useLiveAnnounce = () => useContext(LiveContext).announce;

const ANNOUNCE_MS = 1_500;

// One sentence per group for everything that arrived together.
export function announcementFor(arrivals: Arrival[]): string {
  const sentences: string[] = [];
  for (const group of ["reply", "notification"] as const) {
    const items = arrivals.filter((arrival) => arrival.group === group);
    if (!items.length) continue;
    const people = [...new Set(items.map((item) => item.from).filter(Boolean))];
    const from = people.length === 1 && items.every((item) => item.from) ? ` from ${people[0]}` : "";
    if (group === "reply") sentences.push(`${items.length} new ${items.length === 1 ? "reply" : "replies"}${from}.`);
    else sentences.push(items.length === 1 ? `New notification${from}.` : `${items.length} new notifications${from}.`);
  }
  return sentences.join(" ");
}

// Lets a page react to notices beyond refetching (pills, announcements).
export function useLiveNotices(listener: (notice: LiveNotice) => void) {
  const { subscribe } = useContext(LiveContext);
  const latest = useRef(listener);
  useEffect(() => { latest.current = listener; });
  useEffect(() => subscribe((notice) => latest.current(notice)), [subscribe]);
}

const HIDDEN_DISCONNECT_MS = 60_000;
const OFFLINE_AFTER_MS = 10_000;
const BATCH_MS = 150;
const BATCH_MAX_MS = 1_000;

// Changes to the member's own access mean a new set of channels.
const RECONNECT_KINDS = new Set(["membership.added", "membership.removed", "workspace.created"]);

type Transport = { close: () => void };

export function LiveProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const queryClient = useQueryClient();
  const utils = trpc.useUtils();
  // Kept in a ref so a new utils object never tears the connection down.
  const utilsRef = useRef(utils);
  useEffect(() => { utilsRef.current = utils; });
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const listeners = useRef(new Set<(notice: LiveNotice) => void>());
  const pending = useRef<LiveNotice[]>([]);
  const timers = useRef<{ flush?: ReturnType<typeof setTimeout>; firstAt?: number; offline?: ReturnType<typeof setTimeout> }>({});
  const restart = useRef<() => void>(() => undefined);
  const arrivals = useRef<Arrival[]>([]);
  const announceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [announcement, setAnnouncement] = useState("");
  const announceRef = useRef<(arrival: Arrival) => void>(() => undefined);
  const wasOffline = useRef(false);

  const catchUp = useCallback(() => {
    void queryClient.invalidateQueries({ refetchType: "active" });
  }, [queryClient]);

  // Batches notices for up to BATCH_MS (at most BATCH_MAX_MS), so a burst of
  // changes refetches each affected query once (NFR-3).
  const flush = useCallback(() => {
    const notices = pending.current;
    pending.current = [];
    timers.current.firstAt = undefined;
    if (!notices.length) return;
    const tests = notices.map(affects);
    void queryClient.invalidateQueries({ predicate: (query) => tests.some((test) => test(query.queryKey)), refetchType: "active" });
  }, [queryClient]);

  const receive = useCallback((raw: unknown) => {
    const parsed = liveNoticeSchema.safeParse(raw);
    if (!parsed.success) return;
    const notice = parsed.data;
    for (const listener of listeners.current) listener(notice);
    if (notice.k === "notification.created" && notice.by !== userId) announceRef.current({ group: "notification", from: "" });
    if (notice.u === userId && RECONNECT_KINDS.has(notice.k)) restart.current();
    pending.current.push(notice);
    const now = Date.now();
    timers.current.firstAt ??= now;
    clearTimeout(timers.current.flush);
    timers.current.flush = setTimeout(flush, Math.max(0, Math.min(BATCH_MS, timers.current.firstAt + BATCH_MAX_MS - now)));
  }, [flush, userId]);

  const markOnline = useCallback(() => {
    clearTimeout(timers.current.offline);
    timers.current.offline = undefined;
    setStatus("live");
    if (wasOffline.current) catchUp();
    wasOffline.current = false;
  }, [catchUp]);

  const markDown = useCallback((final = false) => {
    if (final) {
      setStatus("paused");
      return;
    }
    setStatus((current) => (current === "offline" ? "reconnecting" : current));
    if (timers.current.offline) return;
    timers.current.offline = setTimeout(() => {
      wasOffline.current = true;
      setStatus(navigator.onLine ? "paused" : "offline");
    }, OFFLINE_AFTER_MS);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let transport: Transport | null = null;
    const pendingTimers = timers.current;
    let hiddenTimer: ReturnType<typeof setTimeout> | undefined;

    const connect = async () => {
      const token = await utilsRef.current.client.live.token.query().catch(() => null);
      if (cancelled) return;
      if (!token || token.driver === "off") {
        setStatus(token ? "off" : "paused");
        return;
      }
      if (token.driver === "local") {
        const source = new EventSource("/api/live/stream");
        source.onopen = markOnline;
        source.onmessage = (event) => { try { receive(JSON.parse(event.data)); } catch { /* ignore */ } };
        source.onerror = () => markDown();
        transport = { close: () => source.close() };
        return;
      }
      // Accounts on Ably's per-user (MAU) pricing must use the device library
      // in browsers; tokens carry the member's clientId (one MAU per member).
      const { createClient } = await import("@ably/pubsub-device");
      if (cancelled) return;
      const client = createClient({
        authCallback: (_params, callback) => {
          utilsRef.current.client.live.token.query()
            .then((next) => (next.driver === "ably" ? callback(null, next.tokenRequest) : callback("Live updates are off.", null)))
            .catch((error: unknown) => callback(String(error), null));
        },
        closeOnUnload: true,
        echoMessages: false,
      });
      client.connection.on((change) => {
        if (change.current === "connected") markOnline();
        else if (change.current === "failed") markDown(true);
        else if (change.current === "disconnected" || change.current === "suspended") markDown();
      });
      for (const channel of token.channels) {
        void client.channels.get(channel).subscribe("change", (message) => {
          try { receive(typeof message.data === "string" ? JSON.parse(message.data) : message.data); } catch { /* ignore */ }
        });
      }
      transport = { close: () => client.close() };
    };

    const stop = () => {
      transport?.close();
      transport = null;
    };
    const start = () => {
      stop();
      setStatus((current) => (current === "live" ? "live" : "connecting"));
      void connect();
    };
    restart.current = () => {
      start();
      catchUp();
    };

    // Quiet in the background (FR-19); catch up when shown (FR-18).
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenTimer = setTimeout(stop, HIDDEN_DISCONNECT_MS);
        return;
      }
      clearTimeout(hiddenTimer);
      if (!transport) {
        start();
        catchUp();
      }
    };
    const onOnline = () => catchUp();

    start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    return () => {
      cancelled = true;
      clearTimeout(hiddenTimer);
      clearTimeout(pendingTimers.flush);
      clearTimeout(pendingTimers.offline);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      stop();
    };
  }, [userId, receive, markOnline, markDown, catchUp]);

  const subscribe = useCallback((listener: (notice: LiveNotice) => void) => {
    listeners.current.add(listener);
    return () => { listeners.current.delete(listener); };
  }, []);

  const announce = useCallback((arrival: Arrival) => {
    arrivals.current.push(arrival);
    if (announceTimer.current) return;
    announceTimer.current = setTimeout(() => {
      setAnnouncement(announcementFor(arrivals.current));
      arrivals.current = [];
      announceTimer.current = undefined;
    }, ANNOUNCE_MS);
  }, []);
  useEffect(() => { announceRef.current = announce; }, [announce]);
  useEffect(() => () => clearTimeout(announceTimer.current), []);

  const value = useMemo(() => ({ status, subscribe, announce }), [status, subscribe, announce]);
  return <LiveContext.Provider value={value}>
    {children}
    <div aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</div>
  </LiveContext.Provider>;
}

const COPY: Partial<Record<LiveStatus, string>> = {
  offline: "Offline. Changes will appear when you are back online.",
  reconnecting: "Reconnecting…",
  paused: "Live updates paused. This page will catch up when they resume.",
};

// The quiet connection note in the top bar (FR-17): nothing when live.
export function LiveStatusNote() {
  const status = useLiveStatus();
  const text = COPY[status];
  return <p role="status" className="min-w-0 truncate text-xs text-text-muted empty:hidden">{text ?? ""}</p>;
}
