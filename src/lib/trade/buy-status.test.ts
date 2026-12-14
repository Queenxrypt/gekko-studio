import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import { catalogueDecision } from "@/lib/catalogue/status";
import { buyStatus } from "./buy-status";
import { evaluateGate, type GateInputs } from "./gate";
import { APPROVE_ALL, decision, LIVE_MATCHED, NOW, PASSING, tokenState } from "./purchase-test-fixtures";
import { RPC_SECURITIZE_WITH_CLOCK } from "./test-fixtures";
import { parseTokenState } from "./token-state";

const status = (over: Partial<GateInputs> = {}) => buyStatus(evaluateGate({ ...PASSING, ...over }));
const product = (id: string) => TOKENISED_PRODUCTS.find((p) => p.id === id)!;

describe("the one message about buying", () => {
  it("separates every kind of reason", () => {
    const securitize = product("apple-securitize-aapl");
    expect(status()).toMatchObject({ kind: "ready" });
    expect(status({ product: securitize, tokenState: parseTokenState(securitize.mint, RPC_SECURITIZE_WITH_CLOCK, new Date(NOW).toISOString()) })).toMatchObject({ kind: "product", title: "Only issuer-approved wallets can hold this product." });
    expect(status({ eligibility: { state: "decided", decision: decision({ jurisdiction: "US" }) } })).toMatchObject({ kind: "eligibility", title: "The issuer doesn’t offer this product in your region." });
    expect(status({ quote: null, quoteError: "No route" })).toMatchObject({ kind: "temporary", title: "No price is available right now. Try again shortly." });
    expect(status({ quote: { ...PASSING.quote!, order: { ...PASSING.quote!.order, slippageBps: 300 } } })).toMatchObject({ kind: "order" });
    expect(status({ eligibility: { state: "not-configured" } })).toMatchObject({ kind: "gekko", title: "Buying isn’t available in Gekko yet." });
    expect(status({ userAccount: { state: "no-wallet" }, eligibility: { state: "not-checked" } })).toMatchObject({ kind: "input", title: "Connect a wallet to continue." });
  });

  it("with the shipped policy, blames Gekko Studio for listed products and the product only when it is the product", () => {
    for (const p of TOKENISED_PRODUCTS) {
      const s = status({ product: p, tokenState: { ...tokenState, mint: p.mint, extensions: [], mintAuthority: null, freezeAuthority: null }, coingecko: LIVE_MATCHED, policy: undefined, eligibility: { state: "not-configured" }, userAccount: { state: "no-wallet" } });
      const listed = catalogueDecision(p.id).status === "listed";
      expect(s.kind, p.id).toBe(listed ? "gekko" : "product");
      if (listed) expect(s.title).toBe("Buying isn’t available in Gekko yet.");
      expect(`${s.title} ${s.detail}`).not.toMatch(/blocked|G[1-6]|verified/i);
    }
  });

  it("never says ready unless the gate allows the purchase", () => {
    expect(status({ policy: { ...APPROVE_ALL, release: { enabled: false, productIds: [] } } }).kind).toBe("gekko");
  });
});
