import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

// `server-only` throws outside the react-server environment. Next.js enforces
// it at build time. Unit tests run in plain Node, so it is stubbed here.
vi.mock("server-only", () => ({}));

import { getCoinGeckoApiKey, getJupiterApiKey, getOrderStoreConfig, getSolanaRpcUrl, MissingServerEnvError } from "./server";

// Test fixture only: not a real key.
const FAKE_KEY = "test-fixture-not-a-real-key";

describe("getCoinGeckoApiKey", () => {
  it("returns the configured key", () => {
    expect(getCoinGeckoApiKey({ COINGECKO_API_KEY: FAKE_KEY })).toBe(FAKE_KEY);
  });

  it("trims surrounding whitespace", () => {
    expect(getCoinGeckoApiKey({ COINGECKO_API_KEY: `  ${FAKE_KEY}\n` })).toBe(FAKE_KEY);
  });

  it("throws a typed error naming the variable when missing", () => {
    expect(() => getCoinGeckoApiKey({})).toThrow(MissingServerEnvError);
    try {
      getCoinGeckoApiKey({});
    } catch (error) {
      expect(error).toBeInstanceOf(MissingServerEnvError);
      expect((error as MissingServerEnvError).variable).toBe("COINGECKO_API_KEY");
      expect((error as Error).message).toContain("COINGECKO_API_KEY");
    }
  });

  it("treats an empty or whitespace-only value as missing", () => {
    expect(() => getCoinGeckoApiKey({ COINGECKO_API_KEY: "" })).toThrow(MissingServerEnvError);
    expect(() => getCoinGeckoApiKey({ COINGECKO_API_KEY: "   " })).toThrow(MissingServerEnvError);
  });

  it("does not read the environment at import time", async () => {
    // Importing must not throw even when the key is absent.
    await expect(import("./server")).resolves.toBeDefined();
  });
});

describe("server.ts module guard", () => {
  it("imports server-only before any other code", () => {
    const source = readFileSync(fileURLToPath(new URL("./server.ts", import.meta.url)), "utf8");
    const firstStatement = source
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line !== "" && !line.startsWith("//") && !line.startsWith("/*") && !line.startsWith("*"));
    expect(firstStatement).toBe('import "server-only";');
  });
});

describe("getSolanaRpcUrl", () => {
  it("returns a configured https URL", () => {
    expect(getSolanaRpcUrl({ SOLANA_RPC_URL: " https://rpc.example.test/path " })).toBe("https://rpc.example.test/path");
  });

  it("treats a missing or empty value as not configured, with no fallback endpoint", () => {
    for (const env of [{}, { SOLANA_RPC_URL: "" }, { SOLANA_RPC_URL: "   " }]) {
      expect(() => getSolanaRpcUrl(env)).toThrow(MissingServerEnvError);
    }
  });

  it("rejects a non-https value instead of using it", () => {
    for (const value of ["http://rpc.example.test", "rpc.example.test", "wss://rpc.example.test", "ftp://x"]) {
      expect(() => getSolanaRpcUrl({ SOLANA_RPC_URL: value })).toThrow(MissingServerEnvError);
    }
  });
});

describe("getJupiterApiKey", () => {
  it("is optional: empty means keyless", () => {
    expect(getJupiterApiKey({})).toBeNull();
    expect(getJupiterApiKey({ JUPITER_API_KEY: "  " })).toBeNull();
    expect(getJupiterApiKey({ JUPITER_API_KEY: " k " })).toBe("k");
  });
});

describe("getOrderStoreConfig", () => {
  const url = "https://store.example.test";
  it("needs an https URL and a token from the same pair of names", () => {
    expect(getOrderStoreConfig({ UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: "t" })).toEqual({ url, token: "t" });
    expect(getOrderStoreConfig({ KV_REST_API_URL: url, KV_REST_API_TOKEN: "t" })).toEqual({ url, token: "t" });
    for (const env of [{}, { UPSTASH_REDIS_REST_URL: url }, { UPSTASH_REDIS_REST_URL: url, KV_REST_API_TOKEN: "t" }, { UPSTASH_REDIS_REST_URL: "http://store.example.test", UPSTASH_REDIS_REST_TOKEN: "t" }]) {
      expect(getOrderStoreConfig(env)).toBeNull();
    }
  });
});
