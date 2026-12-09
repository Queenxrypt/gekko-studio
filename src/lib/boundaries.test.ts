import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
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
    ]) {
      const first = readFileSync(join(SRC, rel), "utf8").split("\n").find((l) => l.trim() !== "");
      expect(first, rel).toBe('import "server-only";');
    }
  });
});
