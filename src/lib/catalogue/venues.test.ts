import { describe, expect, it } from "vitest";
import type { Fetched } from "@/lib/coingecko/errors";
import type { RwaTickers } from "@/lib/coingecko/rwa";
import { COIN_MARKETS_APPLE_RESPONSE, RWA_APPLE_RESPONSE, RWA_APPLE_TICKERS_RESPONSE } from "@/lib/coingecko/test-fixtures";
import { parseCoinMarkets, parseRwaDetail, parseRwaTickers, type RwaDetail } from "@/lib/coingecko/validate";
import { TOKENISED_PRODUCTS } from "./catalogue";
import { composeLiveView, LAST_GOOD_MAX_AGE_MS } from "./mapping-check";
import { applyVenueFallback, composeVenueView, matchedTokensByProduct } from "./venues";

const AT = "2026-12-09T17:10:00.000Z";
const apple = TOKENISED_PRODUCTS.filter((p) => p.assetId === "apple");
const rwa = (): RwaDetail => parseRwaDetail(JSON.parse(JSON.stringify(RWA_APPLE_RESPONSE)));
const liveFor = (detail: RwaDetail) =>
  composeLiveView("apple", apple, { ok: true, data: detail, fetchedAt: AT }, { ok: true, data: parseCoinMarkets(COIN_MARKETS_APPLE_RESPONSE), fetchedAt: AT });
const tickersOk = (tickers = parseRwaTickers(RWA_APPLE_TICKERS_RESPONSE).tickers): Fetched<RwaTickers> => ({
  ok: true,
  data: { tickers, invalidTickerCount: 0, truncated: false },
  fetchedAt: AT,
});
const tickersFail: Fetched<RwaTickers> = { ok: false, failure: { kind: "server", status: 503, errorCode: null }, failedAt: AT };
const byIdCount = (id: string) => RWA_APPLE_TICKERS_RESPONSE.tickers.filter((t) => t.coin_id === id).length;

describe("venue attribution by exact CoinGecko token ID", () => {
  it("attaches each matched product's own tickers, in CoinGecko's order", () => {
    const view = composeVenueView("apple", matchedTokensByProduct(liveFor(rwa())), tickersOk(), AT);
    if (view.state !== "live") throw new Error("expected live");
    expect(view.byProduct["apple-xstocks-aaplx"]).toHaveLength(byIdCount("apple-xstock"));
    expect(view.byProduct["apple-ondo-aaplon"]).toHaveLength(byIdCount("apple-ondo-tokenized-stock"));
    expect(view.byProduct["apple-backpack-aapl"]).toHaveLength(byIdCount("apple-backpack-securities"));
    const order = RWA_APPLE_TICKERS_RESPONSE.tickers.filter((t) => t.coin_id === "apple-xstock").map((t) => t.market.name);
    expect(view.byProduct["apple-xstocks-aaplx"].map((v) => v.venueName)).toEqual(order);
  });

  it("gives a matched product with no tickers an empty list (CoinGecko lists no markets)", () => {
    const view = composeVenueView("apple", matchedTokensByProduct(liveFor(rwa())), tickersOk(), AT);
    if (view.state !== "live") throw new Error("expected live");
    expect(byIdCount("apple-securitize-tokenized-stock")).toBe(0);
    expect(view.byProduct["apple-securitize-aapl"]).toEqual([]);
  });

  it("ignores tickers of tokens not in the catalogue", () => {
    const view = composeVenueView("apple", matchedTokensByProduct(liveFor(rwa())), tickersOk(), AT);
    if (view.state !== "live") throw new Error("expected live");
    const all = Object.values(view.byProduct).flat();
    expect(all).toHaveLength(RWA_APPLE_TICKERS_RESPONSE.tickers.length - byIdCount("apple-bstocks-tokenized-stock"));
  });

  it("never attributes by symbol, case-insensitive ID or address", () => {
    const base = parseRwaTickers(RWA_APPLE_TICKERS_RESPONSE).tickers[0];
    const lookalikes = [
      { ...base, coinId: "APPLE-XSTOCK" },
      { ...base, coinId: "apple-xstock-2", base: "AAPLX" },
      { ...base, coinId: "other", base: "XSBEHLATCF6HDFPFZ5XEMDQW8NFAVCSP5BDUDRLJZJP" },
    ];
    const view = composeVenueView("apple", matchedTokensByProduct(liveFor(rwa())), tickersOk(lookalikes), AT);
    if (view.state !== "live") throw new Error("expected live");
    expect(Object.values(view.byProduct).flat()).toEqual([]);
  });

  it("gives no venues to a product whose identity did not match", () => {
    const detail = rwa();
    detail.tokens = detail.tokens.map((t) => (t.id === "apple-ondo-tokenized-stock" ? { ...t, platforms: {} } : t));
    const view = composeVenueView("apple", matchedTokensByProduct(liveFor(detail)), tickersOk(), AT);
    if (view.state !== "live") throw new Error("expected live");
    expect("apple-ondo-aaplon" in view.byProduct).toBe(false);
  });

  it("claims no network: venue markets carry none", () => {
    const view = composeVenueView("apple", matchedTokensByProduct(liveFor(rwa())), tickersOk(), AT);
    if (view.state !== "live") throw new Error("expected live");
    for (const v of Object.values(view.byProduct).flat()) {
      expect(Object.keys(v)).not.toContain("network");
      expect(v.pair).toMatch(/^[^/]+\/[^/]+$/);
    }
  });

  it("is unavailable when the tickers request failed", () => {
    expect(composeVenueView("apple", matchedTokensByProduct(liveFor(rwa())), tickersFail, AT)).toEqual({
      state: "unavailable",
      failedAt: AT,
      reason: "server",
    });
  });

  it("finds no matched tokens when live data is unavailable", () => {
    const unavailable = composeLiveView("apple", apple, { ok: false, failure: { kind: "auth", status: 401, errorCode: 10002 }, failedAt: AT }, null);
    expect(matchedTokensByProduct(unavailable).size).toBe(0);
  });
});

describe("applyVenueFallback", () => {
  const live = composeVenueView("apple", matchedTokensByProduct(liveFor(rwa())), tickersOk(), AT);
  if (live.state !== "live") throw new Error("expected live");
  const failed = composeVenueView("apple", new Map(), tickersFail, AT);
  const now = Date.parse(AT);

  it("serves the last good venues as stale after a failure", () => {
    expect(applyVenueFallback(failed, { view: live, storedAtMs: now - 1000 }, now)).toMatchObject({ state: "stale", reason: "server", fetchedAt: AT });
  });

  it("stays unavailable without a recent last good result", () => {
    expect(applyVenueFallback(failed, undefined, now).state).toBe("unavailable");
    expect(applyVenueFallback(failed, { view: live, storedAtMs: now - LAST_GOOD_MAX_AGE_MS - 1 }, now).state).toBe("unavailable");
  });
});
