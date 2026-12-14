import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Client components must never import server-only data access. The
 * "server-only" package already fails the build if they do; this test
 * catches it earlier and names the file.
 */
const SRC = fileURLToPath(new URL("..", import.meta.url));
const SERVER_ONLY_IMPORTS = [
  "@/lib/coingecko/client",
  "@/lib/coingecko/rwa",
  "@/lib/coingecko/cached",
  "@/lib/catalogue/live.server",
  "@/lib/catalogue/live-service",
  "@/lib/catalogue/venue-service",
  "@/components/compare/LiveCompare",
  "@/lib/env/server",
  "@/lib/solana/rpc",
  "@/lib/jupiter/client",
  "@/lib/trade/service",
  "@/lib/trade/order-store",
  "@/lib/trade/transaction.server",
  "@/lib/trade/verifier.server",
  "@/lib/catalogue/price-service",
  "@/lib/coingecko/onchain",
  "@/lib/trade/trade.server",
  "@/components/trade/LiveTrade",
  "@/lib/portfolio/reader",
  "@/lib/portfolio/service",
  "@/lib/portfolio/portfolio.server",
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe("client/server boundary", () => {
  const clientFiles = sourceFiles(SRC).filter((file) =>
    /^\s*["']use client["']/.test(readFileSync(file, "utf8")),
  );

  it("finds the client components", () => {
    expect(clientFiles.length).toBeGreaterThan(3);
  });

  it.each(SERVER_ONLY_IMPORTS)("no client component imports %s", (specifier) => {
    for (const file of clientFiles) {
      expect(readFileSync(file, "utf8"), file).not.toContain(`"${specifier}"`);
    }
  });

  it("server-only data modules start with import \"server-only\"", () => {
    for (const rel of [
      "lib/coingecko/client.ts",
      "lib/coingecko/rwa.ts",
      "lib/coingecko/cached.ts",
      "lib/catalogue/live.server.ts",
      "lib/catalogue/live-service.ts",
      "lib/catalogue/venue-service.ts",
      "lib/env/server.ts",
      "lib/solana/rpc.ts",
      "lib/jupiter/client.ts",
      "lib/trade/service.ts",
      "lib/trade/order-store.ts",
      "lib/trade/transaction.server.ts",
      "lib/trade/verifier.server.ts",
      "lib/catalogue/price-service.ts",
      "lib/coingecko/onchain.ts",
      "lib/portfolio/reader.ts",
      "lib/portfolio/service.ts",
      "lib/portfolio/portfolio.server.ts",
      "lib/trade/trade.server.ts",
      "app/api/trade/respond.ts",
    ]) {
      const first = readFileSync(join(SRC, rel), "utf8").split("\n").find((l) => l.trim() !== "");
      expect(first, rel).toBe('import "server-only";');
    }
  });

  it("no application file imports test fixtures", () => {
    for (const file of sourceFiles(SRC)) {
      if (/test-fixtures\.ts$/.test(file)) continue;
      expect(readFileSync(file, "utf8"), file).not.toMatch(/from ["'][^"']*test-fixtures["']/);
    }
  });

  it("the app never registers a wallet itself; wallets come only from the user's browser", () => {
    // Real wallet extensions announce themselves with wallet-standard:register-wallet. The app only
    // listens for that event (lib/wallet/standard.ts) and contains no wallet of its own.
    for (const file of sourceFiles(SRC)) {
      const text = readFileSync(file, "utf8");
      const rel = relative(SRC, file).split("\\").join("/");
      expect(text, rel).not.toMatch(/Test Wallet|__fakeWallet|fakeWalletMode/);
      expect(text, rel).not.toMatch(/dispatchEvent\(\s*new CustomEvent\(\s*["']wallet-standard:register-wallet/);
      if (rel !== "lib/wallet/standard.ts") expect(text, rel).not.toContain("wallet-standard:register-wallet");
    }
  });
});
