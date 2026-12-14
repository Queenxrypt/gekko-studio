import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import { getIssuerTerms, ISSUER_TERMS } from "./issuer-terms";

describe("issuer terms records", () => {
  it("has a record for every catalogue product, and every one is unverified", () => {
    expect(Object.keys(ISSUER_TERMS).sort()).toEqual(TOKENISED_PRODUCTS.map((p) => p.id).sort());
    for (const product of TOKENISED_PRODUCTS) {
      const terms = getIssuerTerms(product.id);
      expect(terms?.status, product.id).toBe("unverified");
      expect(terms?.researchNote).not.toBe("");
    }
  });

  it("keeps the December 8 research notes for the four Apple products", () => {
    for (const p of TOKENISED_PRODUCTS.filter((x) => x.assetId === "apple")) {
      expect(getIssuerTerms(p.id)?.reviewedOn).toBe("2026-12-08");
    }
    expect(getIssuerTerms("apple-xstocks-aaplx")?.researchNote).toMatch(/restricted-country/);
  });

  it("records every other product as not reviewed, naming its issuer and never implying eligibility", () => {
    for (const p of TOKENISED_PRODUCTS.filter((x) => x.assetId !== "apple")) {
      const terms = getIssuerTerms(p.id);
      expect(terms?.reviewedOn, p.id).toBeNull();
      expect(terms?.researchNote).toContain(p.issuer);
      expect(terms?.researchNote).toMatch(/not been reviewed/);
      expect(terms?.researchNote).not.toMatch(/\b(eligible|approved|verified|safe)\b/i);
    }
  });

  it("returns null for a product outside the catalogue", () => {
    expect(getIssuerTerms("not-a-product")).toBeNull();
  });
});
