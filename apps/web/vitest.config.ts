import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Unit tests (tests/unit) run in Node with no server. API tests (tests/api) need a running
 * server at TEST_BASE_URL; scripts/audit/run-all.ts starts one and runs them.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
      "server-only": path.resolve(__dirname, "tests/support/server-only.ts"),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/api/**/*.test.ts"],
    testTimeout: 180_000,
    hookTimeout: 180_000,
    fileParallelism: false,
  },
});
