import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS } from "./catalogue";
import { hasIssuerFacts, issuerFacts, KNOWN_AUTHORITIES, POWER_TEXT, whoCanBuy, type PowerKey } from "./issuer-facts";
import { isListed, STATUS_EVIDENCE_FILE } from "./status";

interface EvidenceProduct {
  productId: string;
  issuerPublishesMint: boolean;
  extensions: string[];
  mintAuthority: string | null;
  freezeAuthority: string | null;
  permanentDelegate: string | null;
  pauseAuthority: string | null;
}
const evidence = (JSON.parse(readFileSync(new URL(`../../../${STATUS_EVIDENCE_FILE}`, import.meta.url), "utf8")) as { products: EvidenceProduct[] }).products;

describe("issuer facts", () => {
  it("discloses every power recorded onchain for each of the 59 products, and claims none that is absent", () => {
    for (const e of evidence) {
      const product = TOKENISED_PRODUCTS.find((p) => p.id === e.productId)!;
      const powers = issuerFacts(product).powers;
      const recorded: [PowerKey, boolean][] = [
        ["mint-authority", e.mintAuthority !== null],
        ["freeze-authority", e.freezeAuthority !== null],
        ["permanent-delegate", e.permanentDelegate !== null],
        ["pausable", e.pauseAuthority !== null],
        ["transfer-fee", e.extensions.includes("transferFeeConfig")],
        ["transfer-hook", e.extensions.includes("transferHook")],
        ["scaled-ui-authority", e.extensions.includes("scaledUiAmountConfig")],
        ["mint-close", e.extensions.includes("mintCloseAuthority")],
      ];
      for (const [key, present] of recorded) expect(powers.includes(key), `${e.productId} ${key}`).toBe(present);
    }
  });

  it("records the same power holders as the onchain evidence", () => {
    for (const e of evidence) {
      const known = KNOWN_AUTHORITIES[TOKENISED_PRODUCTS.find((p) => p.id === e.productId)!.issuer];
      const live: [PowerKey, string | null][] = [["mint-authority", e.mintAuthority], ["freeze-authority", e.freezeAuthority], ["permanent-delegate", e.permanentDelegate], ["pausable", e.pauseAuthority]];
      for (const [key, address] of live) if (known[key] !== undefined) expect(address, `${e.productId} ${key}`).toBe(known[key]);
    }
  });

  it("names an issuer source for the address exactly when the evidence found one", () => {
    for (const e of evidence) {
      const facts = issuerFacts(TOKENISED_PRODUCTS.find((p) => p.id === e.productId)!);
      expect(facts.mintSource !== null, e.productId).toBe(e.issuerPublishesMint);
    }
  });

  it("has plain text for every power and something to say about every product", () => {
    for (const p of TOKENISED_PRODUCTS) {
      expect(hasIssuerFacts(p.issuer), p.issuer).toBe(true);
      const f = issuerFacts(p);
      for (const k of f.powers) expect(POWER_TEXT[k]).toBeTruthy();
      for (const text of [f.whatYouHold, f.sellingAndRedeeming, ...f.goodToKnow]) expect(text.length, p.id).toBeGreaterThan(10);
      expect(f.goodToKnow.length, p.id).toBeGreaterThan(0);
      expect(JSON.stringify(f), p.id).not.toMatch(/\b(safe|recommended|approved for purchase|verified eligible)\b/i);
    }
  });
});

describe("who can buy", () => {
  it("never reads a missing country list as permission", () => {
    const paxg = whoCanBuy(issuerFacts({ issuer: "Paxos Global" }));
    expect(paxg.summary).toMatch(/doesn’t mean everyone may buy/);
  });

  it("gives every unlisted product a real answer, and the issuer's own page where it has one", () => {
    const who = (issuer: string) => whoCanBuy(issuerFacts({ issuer }));
    expect(who("Securitize").summary).toMatch(/^Only wallets approved by the issuer can hold it\./);
    expect(who("Securitize").source?.url).toBe("https://securitize.io/investments/stocks");
    expect(who("VNX").summary).toMatch(/does not offer VNXAU to the public/);
    expect(who("VNX").source?.url).toBe("https://vnx.li/vnxau/");
    expect(who("Matrixdock").summary).toMatch(/^Not confirmed/);
    for (const p of TOKENISED_PRODUCTS.filter((x) => !isListed(x))) expect(whoCanBuy(issuerFacts(p)).summary, p.id).not.toMatch(/found no list of excluded countries/);
  });

  it("keeps the full list when the summary is shortened", () => {
    const x = whoCanBuy(issuerFacts({ issuer: "xStocks" }));
    expect(x.summary).toBe("Not offered to people in the US, the UK, Iran, North Korea, Syria and 23 other places.");
    for (const name of ["Nigeria", "Philippines", "Zimbabwe", "DR Congo"]) expect(x.fullList).toContain(name);
    const b = whoCanBuy(issuerFacts({ issuer: "Backpack" }));
    expect(b).toMatchObject({ summary: "Not offered to people in the US, the UK, the UAE and Japan.", fullList: "Japan, the UAE, the UK and the US" });
  });

  it("states professional-only countries separately", () => {
    expect(whoCanBuy(issuerFacts({ issuer: "Ondo" })).professionals).toBe("Only professional or qualified investors in the UK, Switzerland, Singapore, Hong Kong, Brazil, Malaysia and the European Economic Area.");
    expect(whoCanBuy(issuerFacts({ issuer: "Tether" })).professionals).toMatch(/the US/);
  });
});
