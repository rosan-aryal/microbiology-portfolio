import type { NextConfig } from "next";

// The browser tests build the site a second time with a made-up profile.
const testProfile = process.env.TEST_PROFILE;

const nextConfig: NextConfig = {
  // Plain files, so any static host can serve them. They land in the out folder.
  output: "export",
  turbopack: {
    root: import.meta.dirname,
    resolveAlias: testProfile ? { "@/content/profile": testProfile } : undefined,
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
