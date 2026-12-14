import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import { describeTokenBehaviour, evaluateGate, PURCHASE_POLICY, type GateInputs, type PurchasePolicy } from "./gate";
import { parseJupiterOrder } from "./jupiter";
import { JUP_QUOTE_SOL_AAPLX, JUP_QUOTE_USDC_SECURITIZE, RPC_AAPLX_WITH_CLOCK, RPC_SECURITIZE_WITH_CLOCK } from "./test-fixtures";
import { parseTokenState } from "./token-state";
import { WRAPPED_SOL_MINT, USDC_MINT } from "./tokens";

const AAPLX = TOKENISED_PRODUCTS.find((p) => p.id === "apple-xstocks-aaplx")!;
const SECURITIZE = TOKENISED_PRODUCTS.find((p) => p.id === "apple-securitize-aapl")!;
const NOW = Date.parse("2026-12-10T12:00:00Z");
const tokenState = parseTokenState(AAPLX.mint, RPC_AAPLX_WITH_CLOCK, new Date(NOW - 1_000).toISOString());

const LIVE_MATCHED: ProductLiveContext = {
  state: "live",
  fetchedAt: new Date(NOW).toISOString(),
  view: {
    productId: AAPLX.id,
    check: { status: "matched", tokenId: "apple-xstock", tokenName: "Apple xStock", issuerId: "xstocks-ecosystem", issuerName: "xStocks", networkCount: 3 },
    market: { currentPrice: 280, priceChangePercentage24h: 0, marketCap: 1e8, totalVolume: 2_000_000, high24h: null, low24h: null, lastUpdated: null, providerStale: false },
    marketNote: null,
  },
};

const quote = { order: parseJupiterOrder(JUP_QUOTE_SOL_AAPLX), requestedInputMint: WRAPPED_SOL_MINT, requestedAmount: "100000000", receivedAtMs: NOW - 2_000 };

const base: GateInputs = {
  product: AAPLX,
  coingecko: LIVE_MATCHED,
  tokenState,
  userAccount: { state: "none" },
  quote,
  quoteError: null,
  nowMs: NOW,
};

/** Approves everything for this product: test-only, to exercise the pass path. */
const APPROVE_ALL: PurchasePolicy = {
  ...PURCHASE_POLICY,
  approvedMappings: [AAPLX.id],
  eligibilityVerifiedFor: [AAPLX.id],
  approvedTokenBehaviours: ["freeze-authority", "permanent-delegate", "pausable"],
  marketQuality: { minVolume24hUsd: 100_000 },
  orderQuality: { maxPriceImpactPct: 1 },
};

const outcomes = (r: ReturnType<typeof evaluateGate>) => Object.fromEntries(r.checks.map((c) => [c.id, c.outcome]));

describe("purchase gate with the shipped policy", () => {
  it("blocks every catalogue product: nothing is approved and eligibility cannot be verified", () => {
    for (const product of TOKENISED_PRODUCTS) {
      const result = evaluateGate({ ...base, product });
      expect(result.purchaseAllowed, product.id).toBe(false);
      expect(result.checks.find((c) => c.id === "G4")?.outcome).toBe("unresolved");
    }
  });

  it("blocks every catalogue product whatever CoinGecko's state, cache status or data freshness", () => {
    const view = LIVE_MATCHED.state === "live" ? LIVE_MATCHED.view : null;
    if (!view) throw new Error("fixture");
    const contexts: ProductLiveContext[] = [
      { state: "loading" },
      { state: "not-integrated" },
      { state: "unavailable", reason: "rate-limited" },
      { state: "unavailable", reason: "server" },
      LIVE_MATCHED,
      { ...LIVE_MATCHED, view: { ...view, market: view.market && { ...view.market, providerStale: true } } },
      { ...LIVE_MATCHED, view: { ...view, market: null, marketNote: "Live market data could not be loaded." } },
      { state: "stale", fetchedAt: new Date(NOW - 3_600_000).toISOString(), failedAt: new Date(NOW).toISOString(), reason: "rate-limited", view },
    ];
    for (const coingecko of contexts) {
      for (const product of TOKENISED_PRODUCTS) {
        const result = evaluateGate({ ...base, product, coingecko });
        expect(result.purchaseAllowed, `${product.id} ${coingecko.state}`).toBe(false);
        expect(result.checks.find((c) => c.id === "G4")?.outcome).toBe("unresolved");
      }
    }
  });

  it("never passes G1 on a stale or unavailable CoinGecko check, even with every approval granted", () => {
    const view = LIVE_MATCHED.state === "live" ? LIVE_MATCHED.view : null;
    if (!view) throw new Error("fixture");
    const stale: ProductLiveContext = { state: "stale", fetchedAt: new Date(NOW - 60_000).toISOString(), failedAt: new Date(NOW).toISOString(), reason: "rate-limited", view };
    for (const coingecko of [stale, { state: "unavailable", reason: "rate-limited" } as ProductLiveContext]) {
      const result = evaluateGate({ ...base, coingecko, policy: APPROVE_ALL });
      expect(result.checks.find((c) => c.id === "G1")?.outcome, coingecko.state).not.toBe("pass");
      expect(result.purchaseAllowed).toBe(false);
    }
  });

  it("keeps G1-G6 distinct with visible reasons", () => {
    const result = evaluateGate(base);
    expect(result.checks.map((c) => c.id)).toEqual(["G1", "G2", "G3", "G4", "G5", "G6"]);
    expect(outcomes(result)).toEqual({ G1: "unresolved", G2: "unresolved", G3: "pass", G4: "unresolved", G5: "unresolved", G6: "unresolved" });
    expect(result.checks[0].summary).toMatch(/not been reviewed/);
    expect(result.checks[3].evidence.join(" ")).toMatch(/cannot verify your eligibility/);
    expect(result.checks[4].summary).toMatch(/No market-quality thresholds/);
    expect(result.checks[5].summary).toMatch(/no price-impact limit has been approved/);
    expect(result.blockers).toHaveLength(5);
  });

  it("a listing, a verified mint and a live quote together still do not allow purchase", () => {
    const r = evaluateGate({ ...base, userAccount: { state: "exists", frozen: false } });
    expect(r.purchaseAllowed).toBe(false);
  });
});

describe("purchase gate pass path (test-only approve-all policy)", () => {
  it("passes only when every check passes", () => {
    const r = evaluateGate({ ...base, policy: APPROVE_ALL });
    expect(outcomes(r)).toEqual({ G1: "pass", G2: "pass", G3: "pass", G4: "pass", G5: "pass", G6: "pass" });
    expect(r.purchaseAllowed).toBe(true);
  });

  it("fails closed on each unknown input", () => {
    const p = { ...base, policy: APPROVE_ALL };
    expect(evaluateGate({ ...p, coingecko: { state: "unavailable", reason: "timeout" } }).purchaseAllowed).toBe(false);
    expect(evaluateGate({ ...p, tokenState: null }).checks.filter((c) => c.outcome === "unresolved").map((c) => c.id)).toEqual(["G1", "G2", "G3"]);
    expect(evaluateGate({ ...p, userAccount: { state: "no-wallet" } }).checks[2].summary).toMatch(/Connect a wallet/);
    expect(evaluateGate({ ...p, userAccount: { state: "unavailable" } }).purchaseAllowed).toBe(false);
    expect(evaluateGate({ ...p, quote: null, quoteError: "No route" }).checks[5]).toMatchObject({ outcome: "unresolved", summary: "No route" });
  });

  it("fails G1 when CoinGecko returns a different mint", () => {
    const mismatch: ProductLiveContext = { ...LIVE_MATCHED, view: { ...LIVE_MATCHED.view, check: { status: "mint-mismatch", tokenId: "apple-xstock", returnedSolanaAddress: "Other" } } } as ProductLiveContext;
    expect(evaluateGate({ ...base, policy: APPROVE_ALL, coingecko: mismatch }).checks[0].outcome).toBe("fail");
  });

  it("G3: fails for a frozen user account, a paused mint, or a frozen default state; waits on stale reads and multiplier changes", () => {
    const p = { ...base, policy: APPROVE_ALL };
    expect(evaluateGate({ ...p, userAccount: { state: "exists", frozen: true } }).checks[2].outcome).toBe("fail");
    expect(evaluateGate({ ...p, tokenState: { ...tokenState, paused: true } }).checks[2].outcome).toBe("fail");
    expect(evaluateGate({ ...p, tokenState: { ...tokenState, defaultAccountState: "frozen" } }).checks[2].outcome).toBe("fail");
    expect(evaluateGate({ ...p, nowMs: NOW + 120_000, quote: { ...quote, receivedAtMs: NOW + 119_000 } }).checks[2].summary).toMatch(/out of date/);
    const nearChange = { ...tokenState, unixTimestamp: tokenState.scaledUi!.newMultiplierEffectiveTimestamp - 300 };
    expect(evaluateGate({ ...p, tokenState: nearChange }).checks[2].summary).toMatch(/multiplier change/);
  });

  it("G2: Securitize fails because new token accounts start frozen", () => {
    const sec = parseTokenState(SECURITIZE.mint, RPC_SECURITIZE_WITH_CLOCK, new Date(NOW).toISOString());
    const r = evaluateGate({ ...base, product: SECURITIZE, tokenState: sec, policy: { ...APPROVE_ALL, approvedMappings: [SECURITIZE.id] } });
    expect(r.checks[1]).toMatchObject({ outcome: "fail" });
    expect(r.checks[1].summary).toMatch(/start frozen/);
    expect(r.checks[2].outcome).toBe("fail");
  });

  it("G6: fails nonsensical, mismatched or empty quotes, and treats an expired quote as unresolved", () => {
    const p = { ...base, policy: APPROVE_ALL };
    const securitizeQuote = { order: parseJupiterOrder(JUP_QUOTE_USDC_SECURITIZE), requestedInputMint: USDC_MINT, requestedAmount: "10000000", receivedAtMs: NOW };
    const r = evaluateGate({ ...p, product: SECURITIZE, quote: securitizeQuote });
    expect(r.checks[5]).toMatchObject({ outcome: "fail" });
    expect(r.checks[5].summary).toMatch(/-100%/);

    expect(evaluateGate({ ...p, quote: { ...quote, requestedAmount: "5" } }).checks[5].outcome).toBe("fail");
    expect(evaluateGate({ ...p, quote: { ...quote, requestedInputMint: USDC_MINT } }).checks[5].outcome).toBe("fail");
    expect(evaluateGate({ ...p, quote: { ...quote, order: { ...quote.order, outAmount: "0", otherAmountThreshold: "0" } } }).checks[5].outcome).toBe("fail");
    expect(evaluateGate({ ...p, quote: { ...quote, order: { ...quote.order, route: [] } } }).checks[5].outcome).toBe("fail");
    expect(evaluateGate({ ...p, quote: { ...quote, receivedAtMs: NOW - 31_000 } }).checks[5]).toMatchObject({ outcome: "unresolved", summary: "The latest quote has expired." });
    expect(evaluateGate({ ...p, policy: { ...APPROVE_ALL, orderQuality: { maxPriceImpactPct: 0.1 } } }).checks[5].outcome).toBe("fail");
  });

  it("G5: fails below an approved volume threshold", () => {
    expect(evaluateGate({ ...base, policy: { ...APPROVE_ALL, marketQuality: { minVolume24hUsd: 10_000_000 } } }).checks[4].outcome).toBe("fail");
  });
});

describe("describeTokenBehaviour", () => {
  it("names issuer controls found on the real AAPLx mint", () => {
    const keys = describeTokenBehaviour(tokenState).map((f) => `${f.key}:${f.severity}`);
    expect(keys).toEqual(
      expect.arrayContaining([
        "freeze-authority:review",
        "permanent-delegate:review",
        "pausable:review",
        "transfer-hook-inactive:info",
        "default-initialized:info",
        "scaled-ui-amount:info",
      ]),
    );
  });

  it("flags unknown extensions for review and active transfer hooks", () => {
    const f = describeTokenBehaviour({
      ...tokenState,
      extensions: [{ name: "somethingNew", state: {} }, { name: "transferHook", state: { programId: "Hook111" } }],
    });
    expect(f.filter((x) => x.severity === "review").map((x) => x.key)).toEqual(expect.arrayContaining(["unknown:somethingNew", "transfer-hook-active"]));
  });
});
