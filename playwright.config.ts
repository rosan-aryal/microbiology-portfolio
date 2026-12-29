import { defineConfig } from "@playwright/test";

// Two real builds: the site as it ships, and the same site with a made-up full profile.
const build = (port: number) => `npx next build && npx next start -p ${port}`;

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  fullyParallel: true,
  workers: 4,
  timeout: 40_000,
  reporter: "list",
  use: { channel: "chrome", baseURL: "http://localhost:3101" },
  webServer: [
    { command: build(3101), port: 3101, timeout: 180_000, reuseExistingServer: !!process.env.REUSE },
    {
      command: build(3102),
      port: 3102,
      reuseExistingServer: !!process.env.REUSE,
      timeout: 180_000,
      env: { TEST_PROFILE: "./tests/fixtures/full.ts" },
    },
  ],
});
