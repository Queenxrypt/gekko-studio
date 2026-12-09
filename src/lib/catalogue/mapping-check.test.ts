import { describe, expect, it } from "vitest";
import type { Fetched } from "@/lib/coingecko/errors";
import { COIN_MARKETS_APPLE_RESPONSE, RWA_APPLE_RESPONSE } from "@/lib/coingecko/test-fixtures";
import { parseCoinMarkets, parseRwaDetail, type CoinMarket, type RwaDetail } from "@/lib/coingecko/validate";
import { TOKENISED_PRODUCTS } from "./catalogue";
import {
  applyFallback,
  checkProductMapping,
  composeLiveView,
  LAST_GOOD_MAX_AGE_MS,
  matchedTokenIds,
  summariseLiveView,
} from "./mapping-check";
import type { TokenisedProduct } from "./types";

const rwa = () => parseRwaDetail(JSON.parse(JSON.stringify(RWA_APPLE_RESPONSE)));
const markets = () => parseCoinMarkets(JSON.parse(JSON.stringify(COIN_MARKETS_APPLE_RESPONSE)));
const apple = TOKENISED_PRODUCTS.filter((p) => p.assetId === "apple");
const xstocks = apple.find((p) => p.symbol === "AAPLx")!;

const FETCHED_AT = "2026-12-09T14:35:00.000Z";
const ok = <T,>(data: T, fetchedAt = FETCHED_AT): Fetched<T> => ({ ok: true, data, fetchedAt });
const fail = <T,>(kind: "rate-limited" | "auth" | "server" = "server"): Fetched<T> => ({
  ok: false,
  failure: { kind, status: 500, errorCode: null },
  failedAt: FETCHED_AT,
});

function withToken(detail: RwaDetail, tokenId: string, patch: Partial<RwaDetail["tokens"][number]>): RwaDetail {
  return { ...detail, tokens: detail.tokens.map((t) => (t.id === tokenId ? { ...t, ...patch } : t)) };
}

describe("checkProductMapping: CoinGecko product ID resolution", () => {
  it("matches all four curated Apple products by exact Solana mint, token ID and issuer ID", () => {
    const results = apple.map((p) => checkProductMapping(p, rwa()));
    expect(results.map((r) => r.status)).toEqual(["matched", "matched", "matched", "matched"]);
    expect(results.map((r) => (r.status === "matched" ? r.tokenId : null))).toEqual([
      "apple-xstock",
      "apple-ondo-tokenized-stock",
      "apple-backpack-securities",
      "apple-securitize-tokenized-stock",
    ]);
  });

  it("reports how many networks CoinGecko tracks for the token", () => {
    const result = checkProductMapping(xstocks, rwa());
    expect(result.status === "matched" && result.networkCount).toBe(6);
  });
});

describe("checkProductMapping: exact mint matching", () => {
  it("does not accept a mint that differs only in letter case", () => {
    const detail = withToken(rwa(), "apple-xstock", {
      platforms: { solana: xstocks.mint.toLowerCase() },
    });
    expect(checkProductMapping(xstocks, detail)).toEqual({
      status: "mint-mismatch",
      tokenId: "apple-xstock",
      returnedSolanaAddress: xstocks.mint.toLowerCase(),
    });
  });

  it("does not accept surrounding whitespace", () => {
    const detail = withToken(rwa(), "apple-xstock", { platforms: { solana: ` ${xstocks.mint}` } });
    expect(checkProductMapping(xstocks, detail).status).toBe("mint-mismatch");
  });

  it("reports a mismatch when the recorded token has no Solana address", () => {
    const detail = withToken(rwa(), "apple-xstock", { platforms: { ethereum: "0xabc" } });
    expect(checkProductMapping(xstocks, detail)).toEqual({
      status: "mint-mismatch",
      tokenId: "apple-xstock",
      returnedSolanaAddress: null,
    });
  });
});

describe("checkProductMapping: identity mismatches and unresolved products", () => {
  it("flags the mint under a different token ID", () => {
    const detail = withToken(rwa(), "apple-xstock", { id: "something-else" });
    const result = checkProductMapping(xstocks, detail);
    expect(result.status).toBe("identity-mismatch");
  });

  it("flags a different issuer ID, even with the right mint and token", () => {
    const detail = withToken(rwa(), "apple-xstock", { issuer: { id: "other-issuer", name: "xStocks" } });
    expect(checkProductMapping(xstocks, detail).status).toBe("identity-mismatch");
  });

  it("flags a token with no issuer", () => {
    const detail = withToken(rwa(), "apple-xstock", { issuer: null });
    expect(checkProductMapping(xstocks, detail).status).toBe("identity-mismatch");
  });

  it("flags an ambiguous mint listed by two tokens", () => {
    const detail = withToken(rwa(), "apple-coinbase-tokenized-stock", {
      platforms: { solana: xstocks.mint },
    });
    expect(checkProductMapping(xstocks, detail)).toMatchObject({ status: "identity-mismatch", tokenId: null });
  });

  it("reports not-found when neither the mint nor the token ID is present", () => {
    const detail = { ...rwa(), tokens: rwa().tokens.filter((t) => t.id !== "apple-xstock") };
    expect(checkProductMapping(xstocks, detail)).toEqual({ status: "not-found" });
  });

  it("never matches on name or ticker: same name and symbol but different mint is not a match", () => {
    const impostor: TokenisedProduct = {
      ...xstocks,
      id: "impostor",
      mint: "11111111111111111111111111111111",
      coingecko: undefined,
    };
    expect(checkProductMapping(impostor, rwa())).toEqual({ status: "not-linked" });
    const linked = { ...impostor, coingecko: { tokenId: "not-listed", issuerId: "x", recordedOn: "2026-12-09" } };
    expect(checkProductMapping(linked, rwa())).toEqual({ status: "not-found" });
  });
});

describe("matchedTokenIds", () => {
  it("returns sorted ids of matched products only", () => {
    const detail = withToken(rwa(), "apple-ondo-tokenized-stock", { platforms: {} });
    expect(matchedTokenIds(apple, detail)).toEqual([
      "apple-backpack-securities",
      "apple-securitize-tokenized-stock",
      "apple-xstock",
    ]);
  });
});

describe("composeLiveView", () => {
  it("is unavailable when the RWA request failed", () => {
    expect(composeLiveView("apple", apple, fail("rate-limited"), null)).toEqual({
      state: "unavailable",
      rwaId: "apple",
      failedAt: FETCHED_AT,
      reason: "rate-limited",
    });
  });

  it("attaches market data to matched products only", () => {
    const detail = withToken(rwa(), "apple-ondo-tokenized-stock", { platforms: {} });
    const view = composeLiveView("apple", apple, ok(detail), ok(markets()));
    if (view.state !== "live") throw new Error("expected live");
    expect(view.products["apple-xstocks-aaplx"].market?.currentPrice).toBeTypeOf("number");
    expect(view.products["apple-ondo-aaplon"].check.status).toBe("mint-mismatch");
    expect(view.products["apple-ondo-aaplon"].market).toBeNull();
    expect(view.marketFailure).toBeNull();
  });

  it("notes a matched product with no market row instead of inventing data", () => {
    const partial = markets().filter((m) => m.id !== "apple-backpack-securities");
    const view = composeLiveView("apple", apple, ok(rwa()), ok(partial));
    if (view.state !== "live") throw new Error("expected live");
    expect(view.products["apple-backpack-aapl"].market).toBeNull();
    expect(view.products["apple-backpack-aapl"].marketNote).toMatch(/no market data/);
  });

  it("keeps identity results when only the market request fails", () => {
    const view = composeLiveView("apple", apple, ok(rwa()), fail<CoinMarket[]>("server"));
    if (view.state !== "live") throw new Error("expected live");
    expect(view.marketFailure).toBe("server");
    expect(Object.values(view.products).every((p) => p.check.status === "matched" && p.market === null)).toBe(true);
  });

  it("marks a price stale when CoinGecko's own update is over 30 minutes older than the fetch", () => {
    const rows = markets().map((m) =>
      m.id === "apple-xstock" ? { ...m, lastUpdated: "2026-12-09T13:00:00.000Z" } : m,
    );
    const view = composeLiveView("apple", apple, ok(rwa()), ok(rows));
    if (view.state !== "live") throw new Error("expected live");
    expect(view.products["apple-xstocks-aaplx"].market?.providerStale).toBe(true);
    expect(view.products["apple-ondo-aaplon"].market?.providerStale).toBe(false);
  });

  it("treats a missing CoinGecko update time as stale", () => {
    const rows = markets().map((m) => ({ ...m, lastUpdated: null }));
    const view = composeLiveView("apple", apple, ok(rwa()), ok(rows));
    if (view.state !== "live") throw new Error("expected live");
    expect(view.products["apple-xstocks-aaplx"].market?.providerStale).toBe(true);
  });

  it("lists CoinGecko Solana tokens missing from the curated mapping without adding them", () => {
    const detail = withToken(rwa(), "apple-dinari-tokenized-stock", {
      platforms: { solana: "So11111111111111111111111111111111111111112" },
    });
    const view = composeLiveView("apple", apple, ok(detail), ok(markets()));
    if (view.state !== "live") throw new Error("expected live");
    expect(view.unmappedSolanaTokens.map((t) => t.tokenId)).toEqual(["apple-dinari-tokenized-stock"]);
    expect(Object.keys(view.products)).toHaveLength(4);
  });
});

describe("applyFallback: curated fallback and stale handling", () => {
  const live = composeLiveView("apple", apple, ok(rwa()), ok(markets()));
  if (live.state !== "live") throw new Error("expected live");
  const unavailable = composeLiveView("apple", apple, fail("server"), null);
  const now = Date.parse(FETCHED_AT);

  it("leaves live views untouched", () => {
    expect(applyFallback(live, undefined, now)).toBe(live);
  });

  it("stays unavailable (curated data only) when nothing was fetched before", () => {
    expect(applyFallback(unavailable, undefined, now).state).toBe("unavailable");
  });

  it("serves the last good result marked stale, with the failure reason", () => {
    const view = applyFallback(unavailable, { view: live, storedAtMs: now - 60_000 }, now);
    expect(view).toMatchObject({ state: "stale", fetchedAt: live.fetchedAt, reason: "server" });
  });

  it("drops the last good result once it is too old", () => {
    const old = { view: live, storedAtMs: now - LAST_GOOD_MAX_AGE_MS - 1 };
    expect(applyFallback(unavailable, old, now).state).toBe("unavailable");
  });
});

describe("summariseLiveView", () => {
  it("counts matched products", () => {
    const detail = withToken(rwa(), "apple-xstock", { platforms: {} });
    const view = composeLiveView("apple", apple, ok(detail), ok(markets()));
    expect(summariseLiveView(view, 4)).toEqual({ state: "live", matched: 3, total: 4, at: FETCHED_AT });
  });
});
