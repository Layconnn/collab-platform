import { afterAll } from "vitest";

// React's scheduler posts follow-up work with setImmediate. If any is still
// queued when a test file's jsdom environment is torn down, it runs without
// `window` and fails the run ("window is not defined", #273). Let it finish
// first: two turns of the event loop cover work queued by queued work.
afterAll(async () => {
  for (let turn = 0; turn < 2; turn += 1) await new Promise<void>((resolve) => setImmediate(resolve));
});
