import { act, cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ token: vi.fn() }));

vi.mock("@/lib/trpc/api-client", () => ({
  trpc: { useUtils: () => ({ client: { live: { token: { query: mocks.token } } } }) },
}));

import { LiveProvider, LiveStatusNote } from "./LiveProvider";

// A stand-in for the browser's EventSource, driven by the test.
class FakeSource {
  static all: FakeSource[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  constructor(public url: string) { FakeSource.all.push(this); }
  close() { this.closed = true; }
  send(notice: object) { this.onmessage?.({ data: JSON.stringify(notice) }); }
}

let queryClient: QueryClient;
const setVisibility = (state: "visible" | "hidden") => {
  Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
  document.dispatchEvent(new Event("visibilitychange"));
};

async function mount() {
  render(
    <QueryClientProvider client={queryClient}>
      <LiveProvider userId="u1"><LiveStatusNote /></LiveProvider>
    </QueryClientProvider>,
  );
  await act(async () => { await Promise.resolve(); });
}

describe("LiveProvider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeSource.all = [];
    vi.stubGlobal("EventSource", FakeSource);
    queryClient = new QueryClient();
    mocks.token.mockResolvedValue({ driver: "local", channels: ["user:u1", "ws:w1"] });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    setVisibility("visible");
  });

  it("connects to the local stream and refreshes affected queries once per burst", async () => {
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    await mount();
    const source = FakeSource.all[0]!;
    expect(source.url).toBe("/api/live/stream");
    act(() => { source.onopen?.(); });
    act(() => {
      source.send({ k: "comment.created", w: "w1", d: "d1", c: "c1", at: 1 });
      source.send({ k: "comment.created", w: "w1", d: "d1", c: "c2", at: 2 });
      source.send({ k: "comment.reacted", w: "w1", d: "d1", c: "c1", at: 3 });
    });
    expect(invalidate).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(200); });
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate.mock.calls[0]![0]).toMatchObject({ refetchType: "active" });
  });

  it("ignores malformed notices", async () => {
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    await mount();
    act(() => { FakeSource.all[0]!.send({ k: "nope", at: 1 }); vi.advanceTimersByTime(200); });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("says Offline only after 10 seconds without a connection, and catches up when back", async () => {
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await mount();
    const source = FakeSource.all[0]!;
    act(() => { source.onopen?.(); source.onerror?.(); });
    expect(screen.getByRole("status").textContent).toBe("");
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(screen.getByRole("status").textContent).toBe("Offline. Changes will appear when you are back online.");
    act(() => { source.onopen?.(); });
    expect(screen.getByRole("status").textContent).toBe("");
    expect(invalidate).toHaveBeenCalledWith({ refetchType: "active" });
  });

  it("stays quiet when live updates are off", async () => {
    mocks.token.mockResolvedValue({ driver: "off" });
    await mount();
    expect(FakeSource.all).toHaveLength(0);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("disconnects a tab hidden for a minute and catches up when it is shown", async () => {
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    await mount();
    const first = FakeSource.all[0]!;
    act(() => { setVisibility("hidden"); vi.advanceTimersByTime(59_000); });
    expect(first.closed).toBe(false);
    act(() => { vi.advanceTimersByTime(1_000); });
    expect(first.closed).toBe(true);
    await act(async () => { setVisibility("visible"); await Promise.resolve(); });
    expect(FakeSource.all).toHaveLength(2);
    expect(invalidate).toHaveBeenCalledWith({ refetchType: "active" });
  });

  it("reconnects with new channels when the member joins a workspace", async () => {
    await mount();
    const first = FakeSource.all[0]!;
    await act(async () => { first.send({ k: "membership.added", w: "w2", u: "u1", at: 1 }); await Promise.resolve(); });
    expect(first.closed).toBe(true);
    expect(FakeSource.all).toHaveLength(2);
  });
});
