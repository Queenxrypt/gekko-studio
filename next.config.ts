import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // create-next-app 16.5.1 defaults, kept unchanged.
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The repository's AGENTS.md is project-owned. Stop `next dev` from writing
  // managed Next.js blocks into it (see node_modules/next/dist/docs/app/
  // api-reference/config/next-config-js/agentRules.md and agentUpgrade.md).
  agentRules: false,
  experimental: {
    // In Next.js 16.5.1 this single setting gates three coupled behaviours
    // (verified in dist/server/lib/start-server.js, router-server.js,
    // build/index.js and docs/.../agentUpgrade.md):
    //   1. Security-advisory upgrade reminders during `next dev` / `next build`.
    //   2. The DevTools "Vulnerability Insight" during `next dev`.
    //   3. A managed upgrade-instructions block that `next dev` writes into
    //      AGENTS.md on every startup.
    // Any value that enables (1) and (2) also enables (3). It is disabled to
    // keep the project-owned AGENTS.md unmodified. Security advisories are
    // covered instead by `npm audit`, which must be run before each commit or
    // deploy.
    agentUpgrade: false,
  },
};

export default nextConfig;
