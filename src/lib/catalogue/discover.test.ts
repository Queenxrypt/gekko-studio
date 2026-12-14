import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import {
  countByCategory,
  filterAssets,
  summariseAssets,
} from "./discover";
import type { TokenisedProduct, UnderlyingAsset } from "./types";

const summaries = summariseAssets(UNDERLYING_ASSETS, TOKENISED_PRODUCTS);
const ids = (list: { asset: { id: string } }[]) => list.map((s) => s.asset.id);

describe("summariseAssets", () => {
  it("counts mapped Solana products and distinct issuers per asset", () => {
    const counts = Object.fromEntries(summaries.map((s) => [s.asset.id, [s.productCount, s.issuerCount]]));
    expect(counts.apple).toEqual([4, 4]);
    expect(counts.nvidia).toEqual([4, 4]);
    expect(counts.tesla).toEqual([4, 4]);
    expect(counts.gold).toEqual([5, 5]);
    expect(counts.microsoft).toEqual([3, 3]);
    expect(counts["circle-internet-group"]).toEqual([3, 3]);
    expect(counts["spdr-gold-shares"]).toEqual([2, 2]);
  });

  const lone: UnderlyingAsset = {
    id: "lone",
    name: "Lone",
    identity: "Lone Corp. common stock", description: "Test asset.",
    ticker: "LONE",
    tickerContext: "test",
    category: "stocks",
  };

  it("reports zero when an asset has no recorded product", () => {
    const [s] = summariseAssets([lone], TOKENISED_PRODUCTS);
    expect(s.productCount).toBe(0);
    expect(s.issuerCount).toBe(0);
  });

  it("supports an asset with a single product from a single issuer", () => {
    const product = { ...TOKENISED_PRODUCTS[0], id: "lone-1", assetId: "lone" } as TokenisedProduct;
    const [s] = summariseAssets([lone], [product]);
    expect(s.productCount).toBe(1);
    expect(s.issuerCount).toBe(1);
    expect(filterAssets([s], { query: "", category: "all" })).toHaveLength(1);
    expect(countByCategory([s], "")).toEqual({ all: 1, stocks: 1, etfs: 0, commodities: 0 });
  });

  it("counts issuers case-insensitively and excludes non-Solana products", () => {
    const asset: UnderlyingAsset = {
      id: "x",
      name: "X",
      identity: "X", description: "Test asset.",
      ticker: "X",
      tickerContext: "test",
      category: "stocks",
    };
    const base = TOKENISED_PRODUCTS[0];
    const products = [
      { ...base, id: "a", assetId: "x", issuer: "Ondo" },
      { ...base, id: "b", assetId: "x", issuer: "ondo" },
      { ...base, id: "c", assetId: "x", network: "ethereum" },
    ] as unknown as TokenisedProduct[];
    const [s] = summariseAssets([asset], products);
    expect(s.productCount).toBe(2);
    expect(s.issuerCount).toBe(1);
  });
});

describe("filterAssets", () => {
  const all = { query: "", category: "all" as const };

  it("returns every asset with no query and the All filter", () => {
    expect(ids(filterAssets(summaries, all))).toEqual(UNDERLYING_ASSETS.map((a) => a.id));
  });

  it.each([
    ["apple", ["apple"]],
    ["NVDA", ["nvidia"]],
    ["  tesla  ", ["tesla"]],
    ["commodities", ["gold"]],
    ["xau", ["gold"]],
    ["AAPLon", ["apple"]],
    ["securitize aapl", ["apple"]],
    ["paxos", ["gold"]],
    ["googl", ["alphabet-class-a"]],
    ["microstrategy", ["microstrategy"]],
    ["gold", ["spdr-gold-shares", "gold"]],
    ["zzz", []],
  ])("search %j matches %j", (query, expected) => {
    expect(ids(filterAssets(summaries, { query, category: "all" }))).toEqual(
      expected,
    );
  });

  it("filters by category", () => {
    const byCategory = (category: "stocks" | "etfs" | "commodities") =>
      UNDERLYING_ASSETS.filter((a) => a.category === category).map((a) => a.id);
    expect(ids(filterAssets(summaries, { query: "", category: "stocks" }))).toEqual(byCategory("stocks"));
    expect(ids(filterAssets(summaries, { query: "", category: "etfs" }))).toEqual([
      "invesco-qqq-etf",
      "spdr-gold-shares",
      "spdr-s-p-500-etf-trust",
    ]);
    expect(ids(filterAssets(summaries, { query: "", category: "commodities" }))).toEqual(["gold"]);
  });

  it("applies search and category together", () => {
    expect(
      ids(filterAssets(summaries, { query: "tesla", category: "stocks" })),
    ).toEqual(["tesla"]);
    expect(
      filterAssets(summaries, { query: "tesla", category: "commodities" }),
    ).toEqual([]);
    expect(
      ids(filterAssets(summaries, { query: "gold", category: "commodities" })),
    ).toEqual(["gold"]);
  });
});

describe("countByCategory", () => {
  it("counts the catalogue per category", () => {
    expect(countByCategory(summaries, "")).toEqual({
      all: 17,
      stocks: 13,
      etfs: 3,
      commodities: 1,
    });
  });

  it("reflects the current search", () => {
    expect(countByCategory(summaries, "gold")).toEqual({
      all: 2,
      stocks: 0,
      etfs: 1,
      commodities: 1,
    });
  });
});
