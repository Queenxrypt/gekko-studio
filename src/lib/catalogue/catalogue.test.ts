import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  COINGECKO_IDS_RECORDED_ON,
  EVIDENCE_FILE,
  EVIDENCE_RECORDED_ON,
  ISSUER_DISPLAY_NAMES,
  MAPPING_RECORDED_ON,
  MAPPING_SOURCE,
  TOKENISED_PRODUCTS,
  UNDERLYING_ASSETS,
} from "./catalogue";

// Base58 alphabet excludes 0, O, I and l. Solana addresses are 32-44 chars.
const BASE58_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const TOKEN_PROGRAMS = [
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
];

interface EvidenceToken {
  tokenId: string;
  issuerId: string | null;
  issuerName: string | null;
  mint: string;
  name: string;
  included: boolean;
  category?: {
    assetType: string;
    tokenName: string;
    nameScreen: { preliminary: boolean; flaggedTerms: string[]; refersToAsset: boolean };
    classification: string | null;
    sources: string[];
    result: "pass" | "unresolved" | "excluded";
    reason: string;
  };
  exclusionReasons: string[];
  onchain: {
    exists: boolean;
    programId?: string;
    accountType?: string;
    decimals?: number;
    initialized?: boolean;
    supplyNonZero?: boolean;
  };
}
interface Evidence {
  checkedAt: string;
  sources: { slot: number };
  assets: { rwaId: string; name: string; assetType: string; tokens: EvidenceToken[] }[];
  categorySources?: { assets?: Record<string, { listing?: { ticker: string; exchange: string } }> };
}

// The committed evidence file (repository root relative to this test).
const evidence = JSON.parse(
  readFileSync(new URL(`../../../${EVIDENCE_FILE}`, import.meta.url), "utf8"),
) as Evidence;
const evidenceTokens = evidence.assets.flatMap((a) => a.tokens.map((t) => ({ asset: a.rwaId, ...t })));

const APPLE_MAPPING = [
  ["apple-xstocks-aaplx", "AAPLx", "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", "apple-xstock", "xstocks-ecosystem"],
  ["apple-ondo-aaplon", "AAPLon", "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo", "apple-ondo-tokenized-stock", "ondo-tokenized-assets"],
  ["apple-backpack-aapl", "AAPL", "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8", "apple-backpack-securities", "backpack-securities-ecosystem"],
  ["apple-securitize-aapl", "AAPL", "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD", "apple-securitize-tokenized-stock", "securitize-ecosystem"],
];

describe("catalogue integrity", () => {
  it("contains the 17 assets of the initial scope: stocks, then ETFs, then commodities", () => {
    expect(UNDERLYING_ASSETS).toHaveLength(17);
    const categories = UNDERLYING_ASSETS.map((a) => a.category);
    expect(categories.filter((c) => c === "stocks")).toHaveLength(13);
    expect(categories.filter((c) => c === "etfs")).toHaveLength(3);
    expect(categories.filter((c) => c === "commodities")).toHaveLength(1);
    const order = ["stocks", "etfs", "commodities"];
    expect([...categories].sort((a, b) => order.indexOf(a) - order.indexOf(b))).toEqual(categories);
  });

  it("has unique asset and product ids", () => {
    const assetIds = UNDERLYING_ASSETS.map((a) => a.id);
    const productIds = TOKENISED_PRODUCTS.map((p) => p.id);
    expect(new Set(assetIds).size).toBe(assetIds.length);
    expect(new Set(productIds).size).toBe(productIds.length);
  });

  it("links every asset to its CoinGecko RWA ID", () => {
    for (const asset of UNDERLYING_ASSETS) expect(asset.coingecko?.rwaId).toBe(asset.id);
  });

  it("only lists Solana products linked to a known asset", () => {
    const assetIds = new Set(UNDERLYING_ASSETS.map((a) => a.id));
    for (const product of TOKENISED_PRODUCTS) {
      expect(product.network).toBe("solana");
      expect(assetIds.has(product.assetId)).toBe(true);
    }
  });

  it("uses well-formed, unique base58 mint addresses", () => {
    const mints = TOKENISED_PRODUCTS.map((p) => p.mint);
    for (const mint of mints) expect(mint).toMatch(BASE58_ADDRESS);
    expect(new Set(mints).size).toBe(mints.length);
  });

  it("lists every asset with at least one product, and no minimum beyond one", () => {
    // Inclusion rule: one qualifying product is enough. Nothing here requires two products or two issuers.
    for (const asset of UNDERLYING_ASSETS) {
      expect(TOKENISED_PRODUCTS.filter((p) => p.assetId === asset.id).length, asset.id).toBeGreaterThanOrEqual(1);
    }
  });

  it("records provenance for every mapping and approves none", () => {
    for (const product of TOKENISED_PRODUCTS) {
      expect(product.mapping.status).toBe("research-candidate");
      expect(product.mapping.source).not.toBe("");
      expect(product.mapping.recordedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(product.coingecko?.recordedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("existing Apple products are preserved", () => {
  it("keeps the IDs, symbols, mints and CoinGecko IDs from PRODUCT_SPEC.md §9.2", () => {
    const apple = TOKENISED_PRODUCTS.filter((p) => p.assetId === "apple");
    expect(apple.map((p) => [p.id, p.symbol, p.mint, p.coingecko?.tokenId, p.coingecko?.issuerId])).toEqual(APPLE_MAPPING);
  });

  it("keeps all four records exactly as committed before Stage 1, field by field (issuer names included)", () => {
    const source = "Project research mapping (PRODUCT_SPEC.md §9.2), from CoinGecko RWA product data";
    const record = (id: string, symbol: string, issuer: string, mint: string, tokenId: string, issuerId: string) => ({
      id,
      assetId: "apple",
      symbol,
      issuer,
      network: "solana",
      mint,
      mapping: { status: "research-candidate", source, recordedOn: "2026-12-08" },
      coingecko: { tokenId, issuerId, recordedOn: "2026-12-09" },
    });
    expect(TOKENISED_PRODUCTS.filter((p) => p.assetId === "apple")).toStrictEqual([
      record("apple-xstocks-aaplx", "AAPLx", "xStocks", "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", "apple-xstock", "xstocks-ecosystem"),
      record("apple-ondo-aaplon", "AAPLon", "Ondo", "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo", "apple-ondo-tokenized-stock", "ondo-tokenized-assets"),
      record("apple-backpack-aapl", "AAPL", "Backpack", "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8", "apple-backpack-securities", "backpack-securities-ecosystem"),
      record("apple-securitize-aapl", "AAPL", "Securitize", "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD", "apple-securitize-tokenized-stock", "securitize-ecosystem"),
    ]);
  });

  it("uses one display name per issuer across every asset", () => {
    const byIssuerId = new Map<string, Set<string>>();
    for (const p of TOKENISED_PRODUCTS) {
      const id = p.coingecko?.issuerId ?? "";
      byIssuerId.set(id, (byIssuerId.get(id) ?? new Set()).add(p.issuer));
    }
    for (const [id, names] of byIssuerId) expect([...names], id).toHaveLength(1);
    expect(byIssuerId.get("ondo-tokenized-assets")).toEqual(new Set(["Ondo"]));
    expect(byIssuerId.get("backpack-securities-ecosystem")).toEqual(new Set(["Backpack"]));
  });

  it("keeps the original mapping record and dates", () => {
    for (const p of TOKENISED_PRODUCTS.filter((x) => x.assetId === "apple")) {
      expect(p.mapping).toEqual({ status: "research-candidate", source: MAPPING_SOURCE, recordedOn: MAPPING_RECORDED_ON });
      expect(p.coingecko?.recordedOn).toBe(COINGECKO_IDS_RECORDED_ON);
    }
  });
});

describe("catalogue matches the recorded evidence", () => {
  it("the evidence covers exactly the catalogue's assets", () => {
    expect(evidence.assets.map((a) => a.rwaId).sort()).toEqual(UNDERLYING_ASSETS.map((a) => a.id).sort());
  });

  it("has one product for every included evidence token, with the same mint, CoinGecko IDs, issuer and asset", () => {
    const included = evidenceTokens.filter((t) => t.included);
    expect(included).toHaveLength(59);
    expect(TOKENISED_PRODUCTS).toHaveLength(59);
    for (const token of included) {
      const product = TOKENISED_PRODUCTS.find((p) => p.mint === token.mint);
      expect(product, token.tokenId).toBeDefined();
      expect(product?.assetId).toBe(token.asset);
      expect(product?.coingecko?.tokenId).toBe(token.tokenId);
      expect(product?.coingecko?.issuerId).toBe(token.issuerId);
      expect(product?.issuer).toBe(ISSUER_DISPLAY_NAMES[token.issuerName ?? ""] ?? token.issuerName);
    }
  });

  it("every included product passed the category check individually, with sources for stocks and ETFs", () => {
    for (const token of evidenceTokens.filter((t) => t.included)) {
      const c = token.category;
      expect(c?.result, token.tokenId).toBe("pass");
      expect(c?.tokenName).toBe(token.name);
      expect(c?.reason).not.toBe("");
      expect(c?.nameScreen.preliminary).toBe(true);
      expect(c?.sources.length, token.tokenId).toBeGreaterThan(0);
      if (c?.assetType === "commodity") expect(c.reason, token.tokenId).toMatch(/per token/);
      if (!c?.nameScreen.refersToAsset) expect(c?.sources.some((s) => s.startsWith("backed-")), token.tokenId).toBe(true);
    }
  });

  it("each stock and ETF ticker and exchange shown in the app matches the recorded listing source", () => {
    const sources = evidence.categorySources;
    for (const asset of UNDERLYING_ASSETS) {
      const listing = sources?.assets?.[asset.id]?.listing;
      if (asset.category === "commodities") continue;
      expect(listing, asset.id).toBeDefined();
      expect(asset.ticker, asset.id).toBe(listing?.ticker);
      expect(asset.tickerContext, asset.id).toBe(listing?.exchange);
    }
  });

  it("leaves out every excluded token, each with a recorded reason", () => {
    const excluded = evidenceTokens.filter((t) => !t.included);
    expect(excluded.map((t) => t.tokenId)).toEqual(["circle-internet-group-backpack-securities", "jp-gold-coin"]);
    // Zero supply (check 2), and no readable issuer source (check 3, unresolved).
    expect(excluded[0].exclusionReasons).toEqual(["Supply is 0."]);
    expect(excluded[1].category?.result).toBe("unresolved");
    for (const token of excluded) {
      expect(token.exclusionReasons.length).toBeGreaterThan(0);
      expect(TOKENISED_PRODUCTS.some((p) => p.mint === token.mint)).toBe(false);
    }
  });

  it("every catalogue product passed the recorded checks: named issuer, initialised mint with supply, token program", () => {
    for (const product of TOKENISED_PRODUCTS) {
      const token = evidenceTokens.find((t) => t.mint === product.mint);
      expect(token?.issuerId, product.id).toBeTruthy();
      expect(token?.onchain.exists).toBe(true);
      expect(token?.onchain.accountType).toBe("mint");
      expect(token?.onchain.initialized).toBe(true);
      expect(token?.onchain.supplyNonZero).toBe(true);
      expect(TOKEN_PROGRAMS).toContain(token?.onchain.programId);
      expect(Number.isInteger(token?.onchain.decimals)).toBe(true);
    }
  });

  it("new products are dated by the evidence check", () => {
    expect(evidence.checkedAt.slice(0, 10)).toBe(EVIDENCE_RECORDED_ON);
    for (const p of TOKENISED_PRODUCTS.filter((x) => x.assetId !== "apple")) {
      expect(p.mapping.recordedOn).toBe(EVIDENCE_RECORDED_ON);
      expect(p.mapping.source).toContain(EVIDENCE_FILE);
    }
  });
});
