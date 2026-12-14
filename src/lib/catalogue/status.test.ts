import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getAssetSummaries, getListedProducts, getProductsByIds, getRecordedProducts, KNOWN_PRODUCT_IDS } from "./index";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import { catalogueDecision, isListed, NOT_LISTED, STATUS_EVIDENCE_FILE, STATUS_REVIEWED_ON } from "./status";

interface EvidenceProduct {
  productId: string;
  issuer: string;
  mint: string;
  coingeckoTokenId: string;
  coingeckoIdentityMatched: boolean;
  issuerPublishesMint: boolean;
  issuerMintEvidence?: { url: string; checkedAt: string; network: string; symbol: string };
  extensions: string[];
  initialised: boolean;
  supply: string;
  lastPricedSwap: { at: string } | null;
}
const evidence = (JSON.parse(readFileSync(new URL(`../../../${STATUS_EVIDENCE_FILE}`, import.meta.url), "utf8")) as { products: EvidenceProduct[] }).products;
const byId = new Map(evidence.map((e) => [e.productId, e]));
const DAY = 86_400_000;

describe("catalogue inventory", () => {
  it("accounts for all 59 products exactly once, in the catalogue and in the evidence", () => {
    expect(TOKENISED_PRODUCTS).toHaveLength(59);
    expect(evidence).toHaveLength(59);
    expect(new Set(evidence.map((e) => e.mint)).size).toBe(59);
    for (const p of TOKENISED_PRODUCTS) expect(byId.get(p.id), p.id).toMatchObject({ mint: p.mint, issuer: p.issuer, coingeckoTokenId: p.coingecko?.tokenId });
  });

  it("reconciles to 46 listed, 2 under research, 9 restricted and 2 dormant", () => {
    const count = (s: string) => TOKENISED_PRODUCTS.filter((p) => catalogueDecision(p.id).status === s).length;
    expect({ listed: count("listed"), research: count("under-research"), restricted: count("restricted"), dormant: count("dormant") }).toEqual({ listed: 46, research: 2, restricted: 9, dormant: 2 });
    const listedBy = (issuer: string) => getListedProducts().filter((p) => p.issuer === issuer).length;
    expect(["xStocks", "Ondo", "Backpack", "Securitize", "Paxos Global", "Tether", "MKS PAMP", "VNX", "Matrixdock"].map(listedBy)).toEqual([16, 16, 11, 0, 1, 1, 1, 0, 0]);
    for (const id of Object.keys(NOT_LISTED)) expect(KNOWN_PRODUCT_IDS.has(id), id).toBe(true);
  });
});

describe("discovery rules", () => {
  it("every listed product passes D1, D2, D3 and D5 in the recorded evidence", () => {
    const reviewed = Date.parse(`${STATUS_REVIEWED_ON}T23:59:59Z`);
    for (const p of getListedProducts()) {
      const e = byId.get(p.id)!;
      expect(e.issuerPublishesMint, p.id).toBe(true);
      expect(e.coingeckoIdentityMatched, p.id).toBe(true);
      expect(e.initialised && Number(e.supply) > 0, p.id).toBe(true);
      expect(reviewed - Date.parse(e.lastPricedSwap?.at ?? ""), p.id).toBeLessThan(7 * DAY);
    }
  });

  it("every product that fails a rule is left out, and the only others held back are VNXAU and approval-only tokens", () => {
    const passes = (e: EvidenceProduct) => e.issuerPublishesMint && e.coingeckoIdentityMatched && e.initialised && e.lastPricedSwap !== null;
    const heldBack = evidence.filter((e) => !isListed({ id: e.productId }) && passes(e));
    expect(heldBack.filter((e) => e.issuer !== "Securitize").map((e) => e.productId)).toEqual(["gold-vnx-vnxau"]);
    expect(evidence.filter((e) => isListed({ id: e.productId }) && !passes(e))).toEqual([]);
    for (const d of Object.values(NOT_LISTED)) expect(d.reason.length).toBeGreaterThan(20);
  });
});

describe("Securitize", () => {
  it("has all nine addresses confirmed by the issuer, and all nine still restricted", () => {
    const rows = evidence.filter((e) => e.issuer === "Securitize");
    expect(rows).toHaveLength(9);
    for (const e of rows) {
      const product = TOKENISED_PRODUCTS.find((p) => p.id === e.productId)!;
      expect(e.issuerPublishesMint, e.productId).toBe(true);
      expect(e.issuerMintEvidence, e.productId).toMatchObject({ url: "https://stocks.securitize.io/", network: "solana", symbol: product.symbol, checkedAt: expect.stringMatching(/^2026-12-14T/) });
      expect(e.extensions, e.productId).toContain("defaultAccountState");
      expect(catalogueDecision(e.productId).status, e.productId).toBe("restricted");
    }
  });
});

describe("where products appear", () => {
  it("shows every asset, and only listed products", () => {
    const summaries = getAssetSummaries();
    expect(summaries.map((s) => s.asset.id)).toEqual(UNDERLYING_ASSETS.map((a) => a.id));
    for (const s of summaries) {
      expect(s.productCount, s.asset.id).toBeGreaterThan(0);
      for (const p of s.products) expect(isListed(p), p.id).toBe(true);
    }
    expect(summaries.reduce((n, s) => n + s.productCount, 0)).toBe(46);
  });

  it("keeps unlisted products recognised for wallets, saved plans and links", () => {
    expect(getRecordedProducts()).toHaveLength(59);
    expect(getProductsByIds(["gold-vnx-vnxau", "apple-securitize-aapl"])).toHaveLength(2);
    expect(KNOWN_PRODUCT_IDS.size).toBe(59);
  });
});
