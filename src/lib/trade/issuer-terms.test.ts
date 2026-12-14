import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import { issuerFacts } from "@/lib/catalogue/issuer-facts";
import { getIssuerTerms, ISSUER_TERMS, termsProblems } from "./issuer-terms";

const NOW = Date.parse("2026-12-14T12:00:00Z");

describe("issuer terms records", () => {
  it("has a record for every product, and every one is unverified research", () => {
    expect(Object.keys(ISSUER_TERMS).sort()).toEqual(TOKENISED_PRODUCTS.map((p) => p.id).sort());
    for (const product of TOKENISED_PRODUCTS) {
      const terms = getIssuerTerms(product.id)!;
      expect(terms.status, product.id).toBe("unverified");
      expect(terms.review?.reviewerKind, product.id).toBe("automated");
      expect(terms.thirdPartyOffering, product.id).toBe("not-stated");
      expect(terms.restrictions.complete, product.id).toBe(false);
      expect(terms.outstanding.length, product.id).toBeGreaterThan(2);
      expect(termsProblems(terms, NOW, 90).length, product.id).toBeGreaterThan(3);
      for (const s of terms.review!.sources) expect(s, product.id).toMatchObject({ url: expect.stringMatching(/^https:\/\//), retrievedOn: "2026-12-14" });
    }
  });

  it("uses exactly the restrictions shown in product details", () => {
    for (const p of TOKENISED_PRODUCTS) {
      const { restrictions } = getIssuerTerms(p.id)!;
      const facts = issuerFacts(p);
      expect(restrictions.prohibited).toEqual(facts.notOffered);
      expect(restrictions.conditional.map((c) => c.jurisdiction)).toEqual(facts.professionalsOnly);
      for (const code of [...facts.notOffered, ...facts.professionalsOnly]) expect(code).toMatch(/^[A-Z]{2}$/);
    }
    expect(getIssuerTerms("nvidia-xstocks-nvdax")?.restrictions.prohibited).toEqual(expect.arrayContaining(["US", "GB", "NG", "IR"]));
  });

  it("asks for different buyer checks depending on the issuer, and never for none", () => {
    for (const p of TOKENISED_PRODUCTS) expect(getIssuerTerms(p.id)!.requiredChecks.length, p.id).toBeGreaterThan(0);
    expect(getIssuerTerms("apple-securitize-aapl")?.requiredChecks).toEqual(["wallet-allowlist"]);
    expect(getIssuerTerms("gold-paxos-paxg")?.requiredChecks).toEqual(["sanctions"]);
    expect(getIssuerTerms("apple-xstocks-aaplx")?.requiredChecks).toContain("us-person");
  });

  it("returns null for a product outside the catalogue", () => {
    expect(getIssuerTerms("not-a-product")).toBeNull();
    expect(getIssuerTerms("toString")).toBeNull();
  });
});
