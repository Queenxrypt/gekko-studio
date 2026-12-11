import type { NextConfig } from "next";

/**
 * Content Security Policy, delivered as REPORT-ONLY: browsers log violations
 * but block nothing. Do not switch it to the enforced header until real
 * wallet extensions and the Vercel preview toolbar have been tested.
 * - script-src needs 'unsafe-inline': Next.js inlines its RSC/bootstrap
 *   scripts, and nonces are incompatible with Partial Prerendering
 *   (node_modules/next/dist/docs/app/guides/content-security-policy.md).
 *   'unsafe-eval' is added in development only, for React dev tooling.
 * - style-src needs 'unsafe-inline' for inline style attributes
 *   (Compare grid, Studio allocation bars).
 * - img-src allows data: for Wallet Standard wallet icons.
 * - Fonts are self-hosted by next/font; every API call is same-origin.
 * - upgrade-insecure-requests is ignored in report-only policies; add it
 *   when the policy is enforced.
 */
function contentSecurityPolicy(isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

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
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy-Report-Only",
            value: contentSecurityPolicy(process.env.NODE_ENV === "development"),
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Clipboard is deliberately not restricted (copy buttons use it).
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
