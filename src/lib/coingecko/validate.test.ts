import { describe, expect, it } from "vitest";
import { COIN_MARKETS_APPLE_RESPONSE, RWA_APPLE_RESPONSE } from "./test-fixtures";
import { MalformedResponseError, parseCoinMarkets, parseRwaDetail } from "./validate";

const clone = <T,>(value: unknown): T => JSON.parse(JSON.stringify(value)) as T;

describe("parseRwaDetail", () => {
  it("maps the recorded response into application types", () => {
    const rwa = parseRwaDetail(RWA_APPLE_RESPONSE);
    expect(rwa).toMatchObject({ id: "apple", symbol: "aapl", name: "Apple", assetType: "stock" });
    const xstock = rwa.tokens.find((t) => t.id === "apple-xstock");
    expect(xstock?.platforms.solana).toBe("XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp");
    expect(xstock?.issuer).toEqual({ id: "xstocks-ecosystem", name: "xStocks" });
    expect(rwa.invalidTokenCount).toBe(0);
  });

  it("rejects non-objects and responses without a tokens array", () => {
    expect(() => parseRwaDetail(null)).toThrow(MalformedResponseError);
    expect(() => parseRwaDetail([])).toThrow(MalformedResponseError);
    const noTokens = clone<Record<string, unknown>>(RWA_APPLE_RESPONSE);
    delete noTokens.tokens;
    expect(() => parseRwaDetail(noTokens)).toThrow(/tokens/);
  });

  it("rejects a response missing a required top-level field", () => {
    const body = clone<Record<string, unknown>>(RWA_APPLE_RESPONSE);
    delete body.asset_type;
    expect(() => parseRwaDetail(body)).toThrow(/asset_type/);
  });

  it("drops incomplete tokens and counts them instead of guessing", () => {
    const body = clone<{ tokens: unknown[] }>(RWA_APPLE_RESPONSE);
    body.tokens.push({ symbol: "x", name: "No id" }, "garbage");
    const rwa = parseRwaDetail(body);
    expect(rwa.tokens).toHaveLength(6);
    expect(rwa.invalidTokenCount).toBe(2);
  });

  it("keeps a token with no issuer as issuer null, and ignores empty addresses", () => {
    const body = clone<{ tokens: Record<string, unknown>[] }>(RWA_APPLE_RESPONSE);
    body.tokens[0].issuer_details = {};
    body.tokens[0].platforms = { solana: "", ethereum: "0xabc" };
    const token = parseRwaDetail(body).tokens[0];
    expect(token.issuer).toBeNull();
    expect(token.platforms).toEqual({ ethereum: "0xabc" });
  });
});

describe("parseCoinMarkets", () => {
  it("maps the recorded response", () => {
    const markets = parseCoinMarkets(COIN_MARKETS_APPLE_RESPONSE);
    const ondo = markets.find((m) => m.id === "apple-ondo-tokenized-stock");
    expect(ondo?.currentPrice).toBeTypeOf("number");
    expect(ondo?.marketCap).toBeTypeOf("number");
    expect(ondo?.lastUpdated).toBe("2026-12-09T14:29:56.000Z");
  });

  it("keeps an explicit zero volume as 0 (as returned)", () => {
    const securitize = parseCoinMarkets(COIN_MARKETS_APPLE_RESPONSE).find(
      (m) => m.id === "apple-securitize-tokenized-stock",
    );
    expect(securitize?.totalVolume).toBe(0);
  });

  it("turns missing, null or non-numeric fields into null, never 0", () => {
    const [row] = parseCoinMarkets([
      { id: "a", symbol: "a", name: "A", current_price: null, market_cap: "12", last_updated: "nope" },
    ]);
    expect(row.currentPrice).toBeNull();
    expect(row.marketCap).toBeNull();
    expect(row.totalVolume).toBeNull();
    expect(row.lastUpdated).toBeNull();
  });

  it("rejects non-arrays and rows without an id", () => {
    expect(() => parseCoinMarkets({})).toThrow(MalformedResponseError);
    expect(() => parseCoinMarkets([{ symbol: "a", name: "A" }])).toThrow(/id/);
  });
});
