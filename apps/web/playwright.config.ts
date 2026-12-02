import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests (tests/e2e) against a running server at TEST_BASE_URL. Each test runs at a
 * desktop and a phone size. The system Chrome is used, so no browser download is needed.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: "../../docs/audit/raw/e2e.json" }]],
  use: {
    baseURL: process.env.TEST_BASE_URL ?? "http://localhost:3123",
    channel: "chrome",
    trace: "off",
    screenshot: "only-on-failure",
    permissions: ["clipboard-read", "clipboard-write"],
  },
  outputDir: "../../docs/audit/raw/e2e-artifacts",
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } } },
  ],
});
