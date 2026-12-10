import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { collectClientFiles, scanFiles } from "./check-client-bundle.mjs";

// Test fixtures only: synthetic build output with no real secrets.
const FAKE_SECRET = "fixture-secret-value-123";

let dir;
function makeBuild(files) {
  dir = mkdtempSync(join(tmpdir(), "gekko-bundle-check-"));
  for (const [path, content] of Object.entries(files)) {
    const full = join(dir, path);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = undefined;
});

describe("check-client-bundle", () => {
  it("collects static files and prerendered html/rsc only", () => {
    const root = makeBuild({
      "static/chunks/a.js": "x",
      "server/app/index.html": "x",
      "server/app/index.rsc": "x",
      "server/app/page.js": "server-only code, not sent to browsers",
    });
    const files = collectClientFiles(root).map((f) => f.replaceAll("\\", "/"));
    expect(files.some((f) => f.endsWith("static/chunks/a.js"))).toBe(true);
    expect(files.some((f) => f.endsWith("server/app/index.html"))).toBe(true);
    expect(files.some((f) => f.endsWith("server/app/index.rsc"))).toBe(true);
    expect(files.some((f) => f.endsWith("server/app/page.js"))).toBe(false);
  });

  it("passes a clean bundle", () => {
    const root = makeBuild({ "static/chunks/a.js": "console.log('hello')" });
    const { findings } = scanFiles(collectClientFiles(root));
    expect(findings).toEqual([]);
  });

  it("flags a forbidden marker", () => {
    const root = makeBuild({ "static/chunks/a.js": "fetch('https://pro-api.coingecko.com/api/v3')" });
    const { findings } = scanFiles(collectClientFiles(root));
    expect(findings.map((f) => f.label)).toContain("pro-api.coingecko.com");
  });

  it("flags test-only wallet code if it ever reaches a client bundle", () => {
    const root = makeBuild({ "static/chunks/a.js": "register({name:'Test Wallet (fixture)'});window.__fakeWalletCalls={}" });
    const labels = scanFiles(collectClientFiles(root)).findings.map((f) => f.label);
    expect(labels).toEqual(expect.arrayContaining(["Test Wallet (fixture)", "__fakeWallet"]));
  });

  it("flags a leaked secret value by variable name, without exposing the value", () => {
    const root = makeBuild({ "static/chunks/a.js": `const k="${FAKE_SECRET}"` });
    const { findings } = scanFiles(collectClientFiles(root), {
      env: { COINGECKO_API_KEY: FAKE_SECRET },
    });
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ kind: "secret-value", label: "COINGECKO_API_KEY" });
    expect(JSON.stringify(findings)).not.toContain(FAKE_SECRET);
  });

  it("ignores absent or very short env values", () => {
    const root = makeBuild({ "static/chunks/a.js": "abc" });
    const { secretValuesChecked } = scanFiles(collectClientFiles(root), {
      env: { COINGECKO_API_KEY: "abc", JUPITER_API_KEY: "" },
    });
    expect(secretValuesChecked).toEqual([]);
  });
});
