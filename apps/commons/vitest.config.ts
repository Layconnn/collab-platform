import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      { find: "@repo/validators/auth", replacement: fileURLToPath(new URL("../../packages/validators/src/auth.ts", import.meta.url)) },
      { find: "@repo/validators/discussion", replacement: fileURLToPath(new URL("../../packages/validators/src/discussion.ts", import.meta.url)) },
      { find: "@repo/validators/decision", replacement: fileURLToPath(new URL("../../packages/validators/src/decision.ts", import.meta.url)) },
      { find: "@repo/validators/comment", replacement: fileURLToPath(new URL("../../packages/validators/src/comment.ts", import.meta.url)) },
      { find: "@repo/validators/workspace", replacement: fileURLToPath(new URL("../../packages/validators/src/workspace.ts", import.meta.url)) },
      { find: "@repo/validators/files", replacement: fileURLToPath(new URL("../../packages/validators/src/files.ts", import.meta.url)) },
      { find: "@repo/validators/live", replacement: fileURLToPath(new URL("../../packages/validators/src/live.ts", import.meta.url)) },
      { find: "@repo/validators", replacement: fileURLToPath(new URL("../../packages/validators/src/index.ts", import.meta.url)) },
      { find: "@", replacement: fileURLToPath(new URL(".", import.meta.url)) },
    ],
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["components/**/*.test.tsx", "lib/**/*.test.ts", "lib/**/*.test.tsx"],
    restoreMocks: true,
  },
});
