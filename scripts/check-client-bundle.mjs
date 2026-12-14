#!/usr/bin/env node
/**
 * Client-bundle secret check. Run after `npm run build`.
 *
 * Scans everything a browser can receive from a production build:
 *   - .next/static/**                        (client JavaScript, CSS, assets)
 *   - .next/server/app/**  .html/.rsc/.body  (prerendered pages and RSC payloads)
 *
 * Fails if it finds:
 *   1. Any forbidden marker string (secret variable names, server-only API
 *      hosts/headers).
 *   2. The actual value of any secret environment variable present in this
 *      process's environment. Values are never printed, only the variable name.
 *      This script does not load .env itself. It checks whatever environment
 *      it runs in (for example a CI or deployment build environment).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const FORBIDDEN_MARKERS = [
  "COINGECKO_API_KEY",
  "x-cg-pro-api-key",
  "pro-api.coingecko.com",
  "JUPITER_API_KEY",
  "SOLANA_RPC_URL",
  "UPSTASH_REDIS_REST",
  "KV_REST_API",
  // Jupiter is called only from server routes (the key, when set, travels in x-api-key).
  "api.jup.ag",
  "x-api-key",
  // Test-only wallet markers: browser tests inject a fake wallet; it must never ship.
  "Test Wallet (fixture)",
  "__fakeWallet",
  "fakeWalletMode",
];

export const SECRET_ENV_VARS = ["COINGECKO_API_KEY", "JUPITER_API_KEY", "SOLANA_RPC_URL", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"];

const PRERENDER_EXTENSIONS = [".html", ".rsc", ".body"];
const MIN_SECRET_LENGTH = 8;

function listFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
}

export function collectClientFiles(nextDir) {
  const staticFiles = listFiles(join(nextDir, "static"));
  const prerendered = listFiles(join(nextDir, "server", "app")).filter((f) =>
    PRERENDER_EXTENSIONS.some((ext) => f.endsWith(ext)),
  );
  return [...staticFiles, ...prerendered];
}

/**
 * Returns findings as { file, kind, label }. `label` is a marker string or an
 * environment variable name, never a secret value.
 */
export function scanFiles(files, { markers = FORBIDDEN_MARKERS, env = {} } = {}) {
  const secretValues = SECRET_ENV_VARS.map((name) => [name, (env[name] ?? "").trim()]).filter(
    ([, value]) => value.length >= MIN_SECRET_LENGTH,
  );
  const findings = [];
  for (const file of files) {
    const content = readFileSync(file, "latin1");
    for (const marker of markers) {
      if (content.includes(marker)) findings.push({ file, kind: "marker", label: marker });
    }
    for (const [name, value] of secretValues) {
      if (content.includes(value)) findings.push({ file, kind: "secret-value", label: name });
    }
  }
  return { findings, secretValuesChecked: secretValues.map(([name]) => name) };
}

function main() {
  const root = process.cwd();
  const nextDir = join(root, ".next");
  if (!existsSync(join(nextDir, "static"))) {
    console.error("check-client-bundle: .next/static not found. Run `npm run build` first.");
    process.exit(2);
  }
  const files = collectClientFiles(nextDir);
  const { findings, secretValuesChecked } = scanFiles(files, { env: process.env });
  console.log(`check-client-bundle: scanned ${files.length} client-reachable files.`);
  console.log(`check-client-bundle: markers checked: ${FORBIDDEN_MARKERS.join(", ")}`);
  console.log(
    `check-client-bundle: secret values checked: ${
      secretValuesChecked.length ? secretValuesChecked.join(", ") : "none present in this environment"
    }`,
  );
  if (findings.length > 0) {
    for (const f of findings) {
      const what = f.kind === "secret-value" ? `value of ${f.label}` : `"${f.label}"`;
      console.error(`  FOUND ${what} in ${relative(root, f.file)}`);
    }
    console.error(`check-client-bundle: FAILED (${findings.length} finding(s)).`);
    process.exit(1);
  }
  console.log("check-client-bundle: PASSED (no findings).");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
