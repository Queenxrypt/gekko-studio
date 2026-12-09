import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";

// Base58 alphabet excludes 0, O, I and l. Solana addresses are 32-44 chars.
const BASE58_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

describe("catalogue integrity", () => {
  it("contains exactly the four approved underlying assets", () => {
    expect(UNDERLYING_ASSETS.map((a) => a.id)).toEqual([
      "apple",
      "nvidia",
      "tesla",
      "gold",
    ]);
  });

  it("has unique asset and product ids", () => {
    const assetIds = UNDERLYING_ASSETS.map((a) => a.id);
    const productIds = TOKENISED_PRODUCTS.map((p) => p.id);
    expect(new Set(assetIds).size).toBe(assetIds.length);
    expect(new Set(productIds).size).toBe(productIds.length);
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

  it("matches the research mapping in PRODUCT_SPEC.md §9.2 exactly", () => {
    expect(
      TOKENISED_PRODUCTS.map((p) => [p.issuer, p.symbol, p.mint]),
    ).toEqual([
      ["xStocks", "AAPLx", "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp"],
      ["Ondo", "AAPLon", "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo"],
      ["Backpack", "AAPL", "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8"],
      ["Securitize", "AAPL", "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD"],
    ]);
  });

  it("records provenance for every mapping and approves none", () => {
    for (const product of TOKENISED_PRODUCTS) {
      expect(product.mapping.status).toBe("research-candidate");
      expect(product.mapping.source).not.toBe("");
      expect(product.mapping.recordedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
