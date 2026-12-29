import type { NextConfig } from "next";

// The tests build the site a second time with a made-up profile. See playwright.config.ts.
const testProfile = process.env.TEST_PROFILE;

const nextConfig: NextConfig = {
  // Plain files, so any static host can serve them. They land in the out folder.
  output: "export",
  poweredByHeader: false,
  distDir: testProfile ? ".next-test" : ".next",
  turbopack: {
    root: import.meta.dirname,
    resolveAlias: testProfile ? { "@/content/profile": testProfile } : undefined,
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
