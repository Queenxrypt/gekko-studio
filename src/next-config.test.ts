import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";

async function headersFor(nodeEnv: string): Promise<Map<string, string>> {
  vi.stubEnv("NODE_ENV", nodeEnv);
  const rules = await nextConfig.headers!();
  expect(rules).toHaveLength(1);
  expect(rules[0].source).toBe("/:path*");
  return new Map(rules[0].headers.map((h) => [h.key, h.value]));
}

describe("security headers (next.config.ts)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sends the baseline headers on every path", async () => {
    const h = await headersFor("production");
    expect(h.get("X-Frame-Options")).toBe("DENY");
    expect(h.get("X-Content-Type-Options")).toBe("nosniff");
    expect(h.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(h.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=(), browsing-topics=()");
    expect(h.get("Permissions-Policy")).not.toMatch(/clipboard/);
  });

  it("delivers the CSP as report-only, never enforced, with no nonce", async () => {
    const h = await headersFor("production");
    expect(h.has("Content-Security-Policy")).toBe(false);
    const csp = h.get("Content-Security-Policy-Report-Only")!;
    expect(csp).toBe(
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; " +
        "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    );
    expect(csp).not.toMatch(/nonce-|unsafe-eval/);
  });

  it("allows 'unsafe-eval' in development only", async () => {
    const h = await headersFor("development");
    expect(h.get("Content-Security-Policy-Report-Only")).toMatch(/script-src 'self' 'unsafe-inline' 'unsafe-eval';/);
  });
});
