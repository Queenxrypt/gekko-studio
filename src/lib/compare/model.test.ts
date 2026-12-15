import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "@/lib/catalogue/catalogue";
import type { AssetLiveView, AssetVenueView } from "@/lib/catalogue/live-types";
import { composeLiveView } from "@/lib/catalogue/mapping-check";
import type { TokenisedProduct, UnderlyingAsset } from "@/lib/catalogue/types";
import { composeVenueView, matchedTokensByProduct } from "@/lib/catalogue/venues";
import type { CoinGeckoErrorKind } from "@/lib/coingecko/errors";
import { COIN_MARKETS_APPLE_RESPONSE, RWA_APPLE_RESPONSE, RWA_APPLE_TICKERS_RESPONSE } from "@/lib/coingecko/test-fixtures";
import { parseCoinMarkets, parseRwaDetail, parseRwaTickers, type CoinMarket, type RwaDetail } from "@/lib/coingecko/validate";
import { buildComparison, CELL_STATE_LABELS, compareAssetOptions, type ComparisonModel, type RowKey } from "./model";

const AT = "2026-12-09T14:35:00.000Z"; // shortly after the recorded market data (14:29 UTC)
const apple = UNDERLYING_ASSETS.find((a) => a.id === "apple")!;
const appleProducts = TOKENISED_PRODUCTS.filter((p) => p.assetId === "apple");
const XSTOCK = "apple-xstocks-aaplx";
const ONDO = "apple-ondo-aaplon";
const SECURITIZE = "apple-securitize-aapl";

const rwa = (): RwaDetail => parseRwaDetail(JSON.parse(JSON.stringify(RWA_APPLE_RESPONSE)));
const markets = (): CoinMarket[] => parseCoinMarkets(JSON.parse(JSON.stringify(COIN_MARKETS_APPLE_RESPONSE)));
const fail = (kind: CoinGeckoErrorKind) => ({ ok: false as const, failure: { kind, status: null, errorCode: null }, failedAt: AT });

function liveView(detail = rwa(), rows: CoinMarket[] | null = markets()): AssetLiveView {
  return composeLiveView("apple", appleProducts, { ok: true, data: detail, fetchedAt: AT }, rows ? { ok: true, data: rows, fetchedAt: AT } : fail("server"));
}
function venueView(live: AssetLiveView): AssetVenueView {
  return composeVenueView(
    "apple",
    matchedTokensByProduct(live),
    { ok: true, data: { tickers: parseRwaTickers(RWA_APPLE_TICKERS_RESPONSE).tickers, invalidTickerCount: 0, truncated: false }, fetchedAt: AT },
    AT,
  );
}
function cellOf(model: ComparisonModel, key: RowKey, productId: string) {
  const row = model.groups.flatMap((g) => g.rows).find((r) => r.key === key);
  if (!row) throw new Error(`row ${key} missing`);
  return row.cells[productId];
}
const rowKeys = (model: ComparisonModel) => model.groups.flatMap((g) => g.rows.map((r) => r.key));

// Synthetic assets: categories and product counts unlike the real catalogue.
const metal: UnderlyingAsset = { id: "test-metal", name: "Test Metal", identity: "A metal", description: "Test asset.", ticker: "TMX", tickerContext: "Test code", category: "commodities" };
const fund: UnderlyingAsset = { id: "test-fund", name: "Test Fund", identity: "A fund", description: "Test asset.", ticker: "TFD", tickerContext: "Test exchange", category: "etfs", coingecko: { rwaId: "test-fund" } };
const product = (assetId: string, n: number): TokenisedProduct => ({
  id: `${assetId}-p${n}`,
  assetId,
  symbol: `P${n}`,
  issuer: `Issuer ${n}`,
  network: "solana",
  mint: `Mint${n}xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`,
  mapping: { status: "research-candidate", source: "test", recordedOn: "2026-12-09" },
});

describe("asset-agnostic structure", () => {
  it("builds a comparison for any asset category and any number of products", () => {
    for (const count of [0, 1, 6]) {
      const products = Array.from({ length: count }, (_, i) => product(metal.id, i + 1));
      const model = buildComparison(metal, products, { state: "not-integrated" }, { state: "not-integrated" });
      expect(model.products).toHaveLength(count);
      for (const row of model.groups.flatMap((g) => g.rows)) expect(Object.keys(row.cells)).toHaveLength(count);
    }
  });

  it("collapses market and venue rows for an asset without live data, rather than repeating 'Not available'", () => {
    const model = buildComparison(metal, [product(metal.id, 1)], { state: "not-integrated" }, { state: "not-integrated" });
    expect(rowKeys(model)).toContain("market-data");
    expect(rowKeys(model)).not.toContain("price");
    expect(rowKeys(model)).not.toContain("venues");
    expect(cellOf(model, "market-data", "test-metal-p1")).toMatchObject({ state: "not-available" });
    expect(cellOf(model, "underlying", "test-metal-p1").note).toContain("Commodities");
  });

  it("shows full market rows for a live-integrated asset of another category", () => {
    const model = buildComparison(fund, [product(fund.id, 1), product(fund.id, 2)], null, null);
    expect(rowKeys(model)).toEqual(expect.arrayContaining(["price", "market-cap", "venues", "spread-depth"]));
    expect(cellOf(model, "price", "test-fund-p1").state).toBe("loading");
  });

  it("lists every catalogue asset as a switcher option with its product count", () => {
    const options = compareAssetOptions([metal, fund], [product(fund.id, 1), product(fund.id, 2)]);
    expect(options).toEqual([
      { id: "test-metal", name: "Test Metal", ticker: "TMX", category: "Commodities", productCount: 0 },
      { id: "test-fund", name: "Test Fund", ticker: "TFD", category: "ETFs", productCount: 2 },
    ]);
  });
});

describe("live CoinGecko values (real recorded responses)", () => {
  const live = liveView();
  const model = buildComparison(apple, appleProducts, live, venueView(live));

  it("shows each product's own token price, attributed to CoinGecko", () => {
    const price = cellOf(model, "price", XSTOCK);
    expect(price).toMatchObject({ state: "value", source: "CoinGecko" });
    expect(price.text).toMatch(/^\$\d{3}\.\d\d$/);
    const row = model.groups.flatMap((g) => g.rows).find((r) => r.key === "price")!;
    expect(row.help).toMatch(/not the underlying asset's price/);
  });

  it("labels market cap and volume as CoinGecko's cross-network figures", () => {
    const rows = model.groups.flatMap((g) => g.rows);
    expect(rows.find((r) => r.key === "market-cap")!.help).toMatch(/every network/);
    expect(rows.find((r) => r.key === "volume-24h")!.help).toMatch(/every network/);
  });

  it("uses CoinGecko's identity for matched products and research for curated fields", () => {
    expect(cellOf(model, "product-name", XSTOCK)).toMatchObject({ text: "Apple xStock", source: "CoinGecko" });
    expect(cellOf(model, "issuer", XSTOCK)).toMatchObject({ text: "xStocks", source: "CoinGecko" });
    expect(cellOf(model, "mint", XSTOCK)).toMatchObject({ text: "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", source: "Research" });
    expect(cellOf(model, "coingecko-check", XSTOCK)).toMatchObject({ state: "value", text: "Matches CoinGecko" });
  });

  it("links product information to the CoinGecko token page by verified token ID", () => {
    expect(cellOf(model, "product-info", ONDO)).toMatchObject({
      state: "value",
      href: "https://www.coingecko.com/en/coins/apple-ondo-tokenized-stock",
      source: "CoinGecko",
    });
    const row = model.groups.flatMap((g) => g.rows).find((r) => r.key === "product-info")!;
    expect(row.help).toMatch(/isn’t written by the issuer/);
  });

  it("shows venues per product, and 'Not provided' when CoinGecko lists none", () => {
    const venues = cellOf(model, "venues", XSTOCK);
    expect(venues.state).toBe("value");
    expect(venues.venues!.length).toBeGreaterThan(5);
    expect(cellOf(model, "venues", SECURITIZE)).toMatchObject({ state: "not-provided", note: "CoinGecko lists no markets for this token." });
  });

  it("shows who can buy, issuer controls and redeeming for every product, and never a purchase status", () => {
    for (const p of appleProducts) {
      for (const key of ["what-you-hold", "who-can-buy", "issuer-controls", "selling"] as const) expect(cellOf(model, key, p.id), `${p.id} ${key}`).toMatchObject({ state: "value", source: "Research" });
    }
    expect(cellOf(model, "issuer-controls", SECURITIZE).text).toMatch(/block wallets it hasn’t approved/);
    expect(JSON.stringify(model)).not.toMatch(/purchase blocked|checks not run/i);
    expect(model.products.find((p) => p.id === SECURITIZE)?.listed).toBe(false);
  });
});

describe("missing, partial, stale and failed data", () => {
  it("hides market data and marks a mismatch when the mint does not match", () => {
    const detail = rwa();
    detail.tokens = detail.tokens.map((t) => (t.id === "apple-xstock" ? { ...t, platforms: { solana: "WrongMint1111111111111111111111111111111111" } } : t));
    const live = liveView(detail);
    const model = buildComparison(apple, appleProducts, live, venueView(live));
    expect(cellOf(model, "coingecko-check", XSTOCK).state).toBe("problem");
    expect(cellOf(model, "price", XSTOCK)).toMatchObject({ state: "not-available", text: null });
    expect(cellOf(model, "venues", XSTOCK).state).toBe("not-available");
    expect(cellOf(model, "product-name", XSTOCK)).toMatchObject({ text: "AAPLx", source: "Research" });
    expect(cellOf(model, "price", ONDO).state).toBe("value");
  });

  it("says 'Not provided' when CoinGecko returns a null field, never a 0", () => {
    const rows = markets().map((m) => (m.id === "apple-xstock" ? { ...m, marketCap: null } : m));
    const live = liveView(rwa(), rows);
    const model = buildComparison(apple, appleProducts, live, venueView(live));
    expect(cellOf(model, "market-cap", XSTOCK)).toMatchObject({ state: "not-provided", text: null });
  });

  it("distinguishes a missing market row (not provided) from a failed market request (unavailable from source)", () => {
    const partial = liveView(rwa(), markets().filter((m) => m.id !== "apple-xstock"));
    expect(cellOf(buildComparison(apple, appleProducts, partial, null), "price", XSTOCK).state).toBe("not-provided");
    const failed = liveView(rwa(), null);
    expect(cellOf(buildComparison(apple, appleProducts, failed, null), "price", XSTOCK).state).toBe("unavailable-from-source");
  });

  it("marks values stale when serving the last good result", () => {
    const live = liveView();
    if (live.state !== "live") throw new Error("expected live");
    const stale: AssetLiveView = { ...live, state: "stale", failedAt: AT, reason: "rate-limited" };
    const model = buildComparison(apple, appleProducts, stale, null);
    expect(cellOf(model, "price", XSTOCK).state).toBe("stale");
    expect(cellOf(model, "price", XSTOCK).text).toMatch(/^\$/);
    expect(cellOf(model, "price", XSTOCK).note).toMatch(/Couldn’t be refreshed\. From /);
    expect(model.liveState).toBe("stale");
  });

  it("marks a price stale when CoinGecko itself has not updated it recently", () => {
    const rows = markets().map((m) => (m.id === "apple-xstock" ? { ...m, lastUpdated: "2026-12-09T10:00:00.000Z" } : m));
    const live = liveView(rwa(), rows);
    const model = buildComparison(apple, appleProducts, live, null);
    expect(cellOf(model, "price", XSTOCK)).toMatchObject({ state: "stale", note: expect.stringMatching(/30 minutes/) });
  });

  it("reports CoinGecko errors as 'Couldn’t load' with the reason", () => {
    const unavailable = composeLiveView("apple", appleProducts, fail("rate-limited"), null);
    const model = buildComparison(apple, appleProducts, unavailable, { state: "unavailable", failedAt: AT, reason: "rate-limited" });
    for (const key of ["price", "coingecko-check", "venues", "product-info"] as const) {
      expect(cellOf(model, key, XSTOCK)).toMatchObject({ state: "unavailable-from-source", source: "CoinGecko" });
    }
    expect(cellOf(model, "price", XSTOCK).note).toMatch(/rate limit/);
    expect(cellOf(model, "issuer", XSTOCK)).toMatchObject({ state: "value", source: "Research", text: "xStocks" });
  });

  it("marks venues unavailable while keeping market data when only the tickers request fails", () => {
    const live = liveView();
    const model = buildComparison(apple, appleProducts, live, { state: "unavailable", failedAt: AT, reason: "timeout" });
    expect(cellOf(model, "venues", XSTOCK).state).toBe("unavailable-from-source");
    expect(cellOf(model, "price", XSTOCK).state).toBe("value");
  });

  it("shows loading, not empty values, before live data arrives", () => {
    const model = buildComparison(apple, appleProducts, null, null);
    expect(cellOf(model, "price", XSTOCK)).toMatchObject({ state: "loading", text: null });
    expect(cellOf(model, "mint", XSTOCK).state).toBe("value");
  });
});

describe("no ranking, scores or recommendations", () => {
  it("uses distinct labels for each state", () => {
    const labels = Object.values(CELL_STATE_LABELS);
    expect(new Set(labels).size).toBe(labels.length);
    expect(labels).toEqual(expect.arrayContaining(["Not provided", "Not available", "Not checked", "Older data", "Couldn’t load", "Doesn’t match"]));
  });

  it("never produces ranking or advice wording", () => {
    const live = liveView();
    const model = buildComparison(apple, appleProducts, live, venueView(live));
    const text = JSON.stringify(model.groups);
    expect(text).not.toMatch(/\b(best|worst|rank(ed|ing)?|score|recommended|top pick|buy now|cheapest)\b/i);
    // Internal checking language stays out of what people read.
    expect(text).not.toMatch(/CoinGecko identity check|curated|issuer ID|token ID|Solana mint|fetched/i);
  });
});

describe("the expanded catalogue", () => {
  it("offers all 17 assets, each with its product count", () => {
    const options = compareAssetOptions(UNDERLYING_ASSETS, TOKENISED_PRODUCTS);
    expect(options).toHaveLength(17);
    expect(options.find((o) => o.id === "gold")?.productCount).toBe(5);
    expect(options.find((o) => o.id === "spdr-gold-shares")?.productCount).toBe(2);
  });

  it("builds Gold's five products (more than the four Compare shows at once) with its price note, and no note for assets without one", () => {
    const gold = UNDERLYING_ASSETS.find((a) => a.id === "gold")!;
    const model = buildComparison(gold, TOKENISED_PRODUCTS.filter((p) => p.assetId === "gold"), null, null);
    expect(model.products).toHaveLength(5);
    expect(model.priceNote).toMatch(/different amounts of gold/);
    expect(buildComparison(apple, appleProducts, null, null).priceNote).toBeNull();
  });
});
