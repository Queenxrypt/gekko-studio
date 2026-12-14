import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import {
  countByCategory,
  filterAssets,
  getProductStatuses,
  shortenAddress,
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
    identity: "Lone Corp. common stock",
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
      identity: "X",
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

describe("getProductStatuses", () => {
  const statuses = getProductStatuses(TOKENISED_PRODUCTS[0]);

  it("returns the six distinct states in order", () => {
    expect(statuses.map((s) => s.key)).toEqual([
      "coingecko-listing",
      "tokenised-identification",
      "solana-mapping",
      "onchain-verification",
      "jupiter-route",
      "purchase-checks",
    ]);
  });

  it("fails closed: purchase is blocked and live checks are not claimed", () => {
    const byKey = Object.fromEntries(statuses.map((s) => [s.key, s]));
    expect(byKey["purchase-checks"].tone).toBe("blocked");
    expect(byKey["onchain-verification"].tone).toBe("unchecked");
    expect(byKey["jupiter-route"].tone).toBe("unchecked");
    expect(byKey["purchase-checks"].state).toBe("Not run");
    expect(byKey["purchase-checks"].detail).toMatch(
      /blocked until all required checks/i,
    );
  });

  it("never phrases a label or state as an outcome", () => {
    for (const s of statuses) {
      expect(s.label).not.toMatch(/\b(passed|verified|approved)\b/i);
      expect(s.state).not.toMatch(/\b(passed|verified|approved)\b/i);
    }
  });
});

describe("shortenAddress", () => {
  it("keeps both ends of a long address", () => {
    expect(shortenAddress("XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp")).toBe(
      "XsbE…JzJp",
    );
  });

  it("leaves short values unchanged", () => {
    expect(shortenAddress("abc")).toBe("abc");
  });
});

describe("getProductStatuses with live CoinGecko context", () => {
  const product = TOKENISED_PRODUCTS[0];
  const matched = {
    productId: product.id,
    check: {
      status: "matched" as const,
      tokenId: "apple-xstock",
      tokenName: "Apple xStock",
      issuerId: "xstocks-ecosystem",
      issuerName: "xStocks",
      networkCount: 6,
    },
    market: null,
    marketNote: null,
  };
  const at = "2026-12-09T14:35:00.000Z";
  const byKey = (list: ReturnType<typeof getProductStatuses>) =>
    Object.fromEntries(list.map((s) => [s.key, s]));

  const contexts = [
    { state: "loading" as const },
    { state: "not-integrated" as const },
    { state: "unavailable" as const, reason: "server" as const },
    { state: "live" as const, fetchedAt: at, view: matched },
    { state: "stale" as const, fetchedAt: at, failedAt: at, reason: "rate-limited" as const, view: matched },
    {
      state: "live" as const,
      fetchedAt: at,
      view: { ...matched, check: { status: "mint-mismatch" as const, tokenId: "apple-xstock", returnedSolanaAddress: null } },
    },
  ];

  it.each(contexts.map((c) => [c.state, c]))(
    "keeps onchain, Jupiter and purchase checks unchanged (%s)",
    (_state, context) => {
      const s = byKey(getProductStatuses(product, context));
      expect(s["onchain-verification"].state).toBe("Not checked");
      expect(s["jupiter-route"].state).toBe("Not checked");
      expect(s["purchase-checks"]).toMatchObject({ state: "Not run", tone: "blocked" });
    },
  );

  it("shows a live match as confirmed, but not as onchain verification", () => {
    const s = byKey(getProductStatuses(product, contexts[3]));
    expect(s["coingecko-listing"]).toMatchObject({ state: "Confirmed live", tone: "confirmed" });
    expect(s["solana-mapping"]).toMatchObject({ state: "Matches CoinGecko", tone: "confirmed" });
    expect(s["solana-mapping"].detail).toMatch(/not an onchain check/);
  });

  it("does not present stale results as live", () => {
    const s = byKey(getProductStatuses(product, contexts[4]));
    expect(s["coingecko-listing"]).toMatchObject({ state: "Confirmed earlier", tone: "recorded" });
    expect(s["coingecko-listing"].detail).toMatch(/refresh failed/);
  });

  it("shows a mint mismatch as a problem, never as confirmed", () => {
    const s = byKey(getProductStatuses(product, contexts[5]));
    expect(s["solana-mapping"]).toMatchObject({ state: "Mismatch", tone: "problem" });
    expect(s["coingecko-listing"].tone).toBe("problem");
  });

  it("falls back to curated research, with the reason, when live data is unavailable", () => {
    const s = byKey(getProductStatuses(product, contexts[2]));
    expect(s["coingecko-listing"]).toMatchObject({ state: "Recorded in research", tone: "recorded" });
    expect(s["coingecko-listing"].detail).toMatch(/Live check unavailable/);
  });

  it("never uses outcome words in any context", () => {
    for (const context of contexts) {
      for (const s of getProductStatuses(product, context)) {
        expect(`${s.label} ${s.state}`).not.toMatch(/\b(passed|verified|approved|buyable|purchasable)\b/i);
      }
    }
  });
});
