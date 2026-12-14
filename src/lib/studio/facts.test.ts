import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "@/lib/catalogue/catalogue";
import type { TokenisedProduct, UnderlyingAsset } from "@/lib/catalogue/types";
import { buildProductFacts } from "./facts";

const asset: UnderlyingAsset = {
  id: "test-fund",
  name: "Test Fund",
  identity: "A synthetic fund used only in tests", description: "Test asset.",
  ticker: "TST",
  tickerContext: "Test",
  category: "etfs",
};

const product = (id: string, assetId: string, issuer: string): TokenisedProduct => ({
  id,
  assetId,
  symbol: id.toUpperCase(),
  issuer,
  network: "solana",
  mint: `mint-${id}`,
  mapping: { status: "research-candidate", source: "test", recordedOn: "2026-12-10" },
});

describe("buildProductFacts", () => {
  it("takes product, issuer, asset and category from the catalogue as recorded", () => {
    const facts = buildProductFacts([product("p1", "test-fund", "Issuer X")], [asset]);
    expect(facts.get("p1")).toEqual({
      productId: "p1",
      symbol: "P1",
      issuer: "Issuer X",
      assetId: "test-fund",
      assetName: "Test Fund",
      categoryId: "etfs",
      categoryLabel: "ETFs",
    });
  });

  it("leaves out a product whose underlying asset is not in the catalogue, rather than guessing", () => {
    const facts = buildProductFacts([product("p2", "missing-asset", "Issuer Y")], [asset]);
    expect(facts.has("p2")).toBe(false);
  });

  it("covers every product in the real catalogue", () => {
    const facts = buildProductFacts();
    expect(facts.size).toBe(TOKENISED_PRODUCTS.length);
    for (const p of TOKENISED_PRODUCTS) {
      const f = facts.get(p.id);
      expect(f?.issuer).toBe(p.issuer);
      expect(f?.assetName).toBe(UNDERLYING_ASSETS.find((a) => a.id === p.assetId)?.name);
    }
  });
});

describe("buildProductFacts with the catalogue", () => {
  it("covers every catalogue product with its issuer, asset and category", () => {
    const facts = buildProductFacts(TOKENISED_PRODUCTS, UNDERLYING_ASSETS);
    expect(facts.size).toBe(59);
    expect(facts.get("spdr-s-p-500-etf-trust-ondo-spyon")).toMatchObject({ issuer: "Ondo", categoryLabel: "ETFs" });
    expect(facts.get("gold-paxos-paxg")).toMatchObject({ issuer: "Paxos Global", assetName: "Gold", categoryLabel: "Commodities" });
  });

  it("groups one issuer under one name across assets (Apple and NVIDIA from Ondo)", () => {
    const facts = buildProductFacts(TOKENISED_PRODUCTS, UNDERLYING_ASSETS);
    expect(facts.get("apple-ondo-aaplon")?.issuer).toBe(facts.get("nvidia-ondo-nvdaon")?.issuer);
  });
});
