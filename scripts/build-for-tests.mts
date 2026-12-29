/**
 * Builds the site twice for the browser tests: as it ships, and with a made-up full profile.
 * One after the other, because both builds work inside the .next folder.
 */
import { spawnSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";

for (const [folder, profile] of [
  ["test-results/site-full", "./tests/fixtures/full.ts"],
  ["test-results/site", ""],
]) {
  const { status } = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
    stdio: "inherit",
    // Render gives a build its address this way. The full profile has an address of its own.
    env: { ...process.env, TEST_PROFILE: profile, RENDER_EXTERNAL_URL: "https://portfolio.onrender.com" },
  });
  if (status) process.exit(status);
  rmSync(folder, { recursive: true, force: true });
  cpSync("out", folder, { recursive: true });
  // The made-up person has a CV. It never goes into the site that ships.
  if (profile) cpSync("tests/fixtures/public", folder, { recursive: true });
}
