import { defineConfig } from "@playwright/test";

// Two real builds, made by scripts/build-for-tests.mts and served like a static host does:
// the site as it ships, and the same site with a made-up full profile.
const reuseExistingServer = !!process.env.REUSE;

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  outputDir: "test-results/runs",
  fullyParallel: true,
  workers: 3,
  timeout: 40_000,
  reporter: "list",
  use: { channel: "chrome", baseURL: "http://localhost:3101" },
  webServer: [
    { command: "node scripts/serve.mts test-results/site 3101", port: 3101, reuseExistingServer },
    { command: "node scripts/serve.mts test-results/site-full 3102", port: 3102, reuseExistingServer },
  ],
});
