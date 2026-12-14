import { describe, expect, it } from "vitest";
import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import { isListed } from "@/lib/catalogue/status";
import { KNOWN_AUTHORITIES } from "@/lib/catalogue/issuer-facts";
import { readTokenControls } from "./controls";
import { APPROVED_WALLETS_ONLY, evaluateGate, orderPricePerToken, passesBeforeOrder, type CheckId, type GateInputs } from "./gate";
import { parseJupiterOrder } from "./jupiter";
import { PURCHASE_POLICY, type PurchasePolicy } from "./policy";
import { APPROVE_ALL, AAPLX, decision, jupiterOrder, LIVE_MATCHED, NOW, PASSING, REVIEW, SOLANA_MARKET, TERMS, tokenState } from "./purchase-test-fixtures";
import { JUP_QUOTE_USDC_SECURITIZE, RPC_SECURITIZE_WITH_CLOCK } from "./test-fixtures";
import { parseTokenState, type TokenState } from "./token-state";
import { USDC_MINT } from "./tokens";

// Unit tests. The approvals are invented (purchase-test-fixtures.ts) and say nothing about any real product.

const SECURITIZE = TOKENISED_PRODUCTS.find((p) => p.id === "apple-securitize-aapl")!;
const run = (over: Partial<GateInputs> = {}) => evaluateGate({ ...PASSING, ...over });
const check = (id: CheckId, over: Partial<GateInputs> = {}) => run(over).checks.find((c) => c.id === id)!;
const withPolicy = (over: Partial<PurchasePolicy>): Partial<GateInputs> => ({ policy: { ...APPROVE_ALL, ...over } });
const outcomes = (r: ReturnType<typeof evaluateGate>) => Object.fromEntries(r.checks.map((c) => [c.id, c.outcome]));
const withExtension = (name: string, state: Record<string, unknown>): TokenState => ({
  ...tokenState,
  extensions: [...tokenState.extensions.filter((e) => e.name !== name), { name, state }],
});

describe("shipped policy", () => {
  it("has purchases switched off and no verified issuer terms", () => {
    expect(PURCHASE_POLICY.release).toEqual({ enabled: false, productIds: [] });
    expect(Object.values(PURCHASE_POLICY.issuerTerms).every((t) => t.status === "unverified")).toBe(true);
  });

  it("allows no product, whatever CoinGecko's state, even with a favourable eligibility decision", () => {
    const { view } = LIVE_MATCHED;
    const contexts: ProductLiveContext[] = [
      { state: "loading" },
      { state: "not-integrated" },
      { state: "unavailable", reason: "rate-limited" },
      LIVE_MATCHED,
      { ...LIVE_MATCHED, view: { ...view, market: { ...view.market!, providerStale: true } } },
      { ...LIVE_MATCHED, view: { ...view, market: null } },
      { state: "stale", fetchedAt: new Date(NOW - 3_600_000).toISOString(), failedAt: new Date(NOW).toISOString(), reason: "rate-limited", view },
    ];
    for (const coingecko of contexts) {
      for (const product of TOKENISED_PRODUCTS) {
        const r = run({ product, coingecko, tokenState: { ...tokenState, mint: product.mint }, eligibility: { state: "decided", decision: decision({ productId: product.id }) }, policy: undefined });
        expect(r, product.id).toMatchObject({ purchaseAllowed: false, released: false });
        expect(r.status).not.toBe("eligible");
        expect(r.checks.find((c) => c.id === "G4")?.outcome).not.toBe("pass");
      }
    }
  });

  it("says which part is Gekko Studio's own limit and which is not", () => {
    const r = run({ policy: undefined, eligibility: { state: "not-configured" } });
    expect(outcomes(r)).toEqual({ G1: "pass", G2: "pass", G3: "pass", G4: "unresolved", G5: "pass", G6: "pass" });
    expect(r.checks[3].cause).toBe("gekko");
  });
});

describe("purchase status", () => {
  it("is allowed only when all six checks pass and the product is released", () => {
    const r = run();
    expect(outcomes(r)).toEqual({ G1: "pass", G2: "pass", G3: "pass", G4: "pass", G5: "pass", G6: "pass" });
    expect(r).toMatchObject({ status: "eligible", released: true, purchaseAllowed: true, blockers: [] });
  });

  it("is never allowed while the product is not released, even when all six checks pass", () => {
    for (const release of [{ enabled: false, productIds: [AAPLX.id] }, { enabled: true, productIds: [] }, { enabled: true, productIds: [SECURITIZE.id] }]) {
      const r = run(withPolicy({ release }));
      expect(r).toMatchObject({ status: "eligible", released: false, purchaseAllowed: false });
      expect(passesBeforeOrder(r)).toBe(false);
    }
  });

  it("is not allowed when any single check is unresolved or failed", () => {
    const unresolved: Record<CheckId, Partial<GateInputs>> = {
      G1: { coingecko: { state: "stale", fetchedAt: "x", failedAt: "x", reason: "timeout", view: LIVE_MATCHED.view } },
      G2: { tokenState: withExtension("somethingNew", {}) },
      G3: { userAccount: { state: "unavailable" } },
      G4: { eligibility: { state: "not-configured" } },
      G5: { coingecko: { ...LIVE_MATCHED, view: { ...LIVE_MATCHED.view, market: null } } },
      G6: { quote: { ...PASSING.quote!, order: { ...jupiterOrder, feeBps: null } } },
    };
    for (const [id, over] of Object.entries(unresolved)) {
      const r = run(over);
      expect(r.blockers.map((c) => c.id), id).toContain(id);
      expect(r, id).toMatchObject({ status: "unresolved", purchaseAllowed: false });
      for (const b of r.blockers) expect(b.cause, `${id} ${b.id}`).not.toBeNull();
    }
    expect(run({ userAccount: { state: "exists", frozen: true } })).toMatchObject({ status: "blocked", purchaseAllowed: false });
  });

  it("needs G1-G4, but not an order, before an order is requested", () => {
    expect(passesBeforeOrder(run({ quote: null }))).toBe(true);
    expect(passesBeforeOrder(run({ quote: null, eligibility: { state: "not-configured" } }))).toBe(false);
  });
});

describe("G1 right token", () => {
  it("passes without a manual approval when the issuer, CoinGecko and the chain agree", () => {
    expect(check("G1", { policy: undefined }).outcome).toBe("pass");
  });

  it("fails when CoinGecko returns a different address", () => {
    const coingecko: ProductLiveContext = { ...LIVE_MATCHED, view: { ...LIVE_MATCHED.view, check: { status: "mint-mismatch", tokenId: "apple-xstock", returnedSolanaAddress: "Other" } } };
    expect(check("G1", { coingecko })).toMatchObject({ outcome: "fail", cause: "product" });
  });

  it("is temporarily unresolved on stale or unavailable listing data, or an unread token", () => {
    const stale: ProductLiveContext = { state: "stale", fetchedAt: "x", failedAt: "x", reason: "timeout", view: LIVE_MATCHED.view };
    for (const over of [{ coingecko: stale }, { coingecko: { state: "unavailable", reason: "timeout" } as const }, { tokenState: null }, { tokenState: { ...tokenState, mint: "Other" } }]) {
      expect(check("G1", over)).toMatchObject({ outcome: "unresolved", cause: "temporary" });
    }
  });

  it("does not pass for any product that is not listed", () => {
    for (const product of TOKENISED_PRODUCTS.filter((p) => !isListed(p))) {
      expect(check("G1", { product, tokenState: { ...tokenState, mint: product.mint } }), product.id).toMatchObject({ outcome: "unresolved", cause: "product" });
    }
  });
});

describe("a confirmed address is not an approval", () => {
  it("never allows a Securitize product, even for an approved wallet with the release switch on", () => {
    const token = parseTokenState(SECURITIZE.mint, RPC_SECURITIZE_WITH_CLOCK, new Date(NOW).toISOString());
    const policy = { ...APPROVE_ALL, release: { enabled: true, productIds: [SECURITIZE.id] } };
    for (const userAccount of [{ state: "no-wallet" }, { state: "none" }, { state: "exists", frozen: true }, { state: "exists", frozen: false }] as const) {
      const r = run({ product: SECURITIZE, tokenState: token, userAccount, policy });
      expect(r.checks[0]).toMatchObject({ id: "G1", outcome: "unresolved", summary: "Only issuer-approved wallets can hold this product." });
      expect(r.checks[0].evidence).toContain("The issuer publishes this address (Securitize stocks site).");
      expect(r.purchaseAllowed).toBe(false);
      expect(passesBeforeOrder(r)).toBe(false);
    }
  });
});

describe("G2 issuer powers", () => {
  it("does not refuse a token because powers exist, but always tells the buyer about them", () => {
    const c = check("G2");
    expect(c).toMatchObject({ outcome: "pass", cause: null });
    expect(c.warnings).toEqual(expect.arrayContaining(["The issuer can move or destroy tokens in any wallet.", "The issuer can freeze the tokens in a wallet, so they can’t be moved.", "The issuer can pause all transfers of the token."]));
    expect(c.evidence.join(" ")).toContain(tokenState.freezeAuthority as string);
  });

  it("stops when a recorded power moves to another address", () => {
    const changed: TokenState[] = [
      { ...tokenState, freezeAuthority: "NewAuthority1111111111111111111111111111111" },
      { ...tokenState, mintAuthority: "NewAuthority1111111111111111111111111111111" },
      withExtension("permanentDelegate", { delegate: "NewDelegate" }),
      withExtension("pausableConfig", { authority: "NewPauser", paused: false }),
    ];
    for (const state of changed) expect(check("G2", { tokenState: state })).toMatchObject({ outcome: "unresolved", cause: "product", summary: expect.stringMatching(/have changed/) });
    expect(KNOWN_AUTHORITIES.xStocks["freeze-authority"]).toBe(tokenState.freezeAuthority);
  });

  it("stops when a power appears that product details do not mention", () => {
    const fee = { epoch: 1, transferFeeBasisPoints: 0, maximumFee: 5 };
    const state = withExtension("transferFeeConfig", { olderTransferFee: fee, newerTransferFee: fee, transferFeeConfigAuthority: "Setter", withdrawWithheldAuthority: "W" });
    expect(check("G2", { tokenState: state })).toMatchObject({ outcome: "unresolved", summary: expect.stringMatching(/have changed/) });
  });

  it("never accepts an unrecognised extension, an unreadable setting or an active transfer hook", () => {
    for (const state of [withExtension("somethingNew", {}), withExtension("permanentDelegate", {}), withExtension("pausableConfig", { authority: "X" }), withExtension("transferFeeConfig", {}), withExtension("transferHook", { programId: "Hook", authority: null })]) {
      expect(readTokenControls(state).filter((c) => c.severity === "unknown")).toHaveLength(1);
      expect(check("G2", { tokenState: state }).outcome).toBe("unresolved");
    }
  });

  it("fails for a token that cannot be transferred or is not set up", () => {
    expect(check("G2", { tokenState: withExtension("nonTransferable", {}) })).toMatchObject({ outcome: "fail", cause: "product" });
    expect(check("G2", { tokenState: { ...tokenState, isInitialized: false } }).outcome).toBe("fail");
  });

  it("is unresolved when the token cannot be read", () => {
    expect(check("G2", { tokenState: null })).toMatchObject({ outcome: "unresolved", cause: "temporary" });
  });
});

describe("G3 live token state", () => {
  it("fails for a frozen user account, a paused mint or a frozen default state", () => {
    expect(check("G3", { userAccount: { state: "exists", frozen: true } }).outcome).toBe("fail");
    expect(check("G3", { tokenState: { ...tokenState, paused: true } }).outcome).toBe("fail");
    expect(check("G3", { tokenState: { ...tokenState, defaultAccountState: "frozen" } }).outcome).toBe("fail");
  });

  it("tells a product rule, a frozen personal account and a pause apart", () => {
    const sec = { product: SECURITIZE, tokenState: parseTokenState(SECURITIZE.mint, RPC_SECURITIZE_WITH_CLOCK, new Date(NOW).toISOString()) };
    for (const userAccount of [{ state: "no-wallet" }, { state: "none" }, { state: "exists", frozen: true }] as const) {
      expect(check("G3", { ...sec, userAccount }), userAccount.state).toMatchObject({ outcome: "fail", cause: "product", summary: APPROVED_WALLETS_ONLY });
    }
    expect(check("G3", { ...sec, userAccount: { state: "exists", frozen: false } }).outcome).toBe("pass");
    expect(check("G3", { userAccount: { state: "exists", frozen: true } }).cause).toBe("eligibility");
    expect(check("G3", { tokenState: { ...tokenState, paused: true } }).cause).toBe("temporary");
  });

  it("is unresolved without a wallet, on stale or future reads, for another mint, or near a multiplier change", () => {
    expect(check("G3", { userAccount: { state: "no-wallet" } }).summary).toMatch(/Connect a wallet/);
    expect(check("G3", { userAccount: { state: "unavailable" } }).outcome).toBe("unresolved");
    expect(check("G3", { tokenState: null }).outcome).toBe("unresolved");
    expect(check("G3", { tokenState: { ...tokenState, mint: "Other" } }).outcome).toBe("unresolved");
    expect(check("G3", { nowMs: NOW + 120_000 }).summary).toMatch(/out of date/);
    expect(check("G3", { nowMs: NOW - 120_000 }).outcome).toBe("unresolved");
    const near = { ...tokenState, unixTimestamp: tokenState.scaledUi!.newMultiplierEffectiveTimestamp - 300 };
    expect(check("G3", { tokenState: near }).summary).toMatch(/updating how token amounts/);
  });
});

describe("G4 issuer terms and eligibility", () => {
  const terms = (over: Partial<typeof TERMS>) => withPolicy({ issuerTerms: { [AAPLX.id]: { ...TERMS, ...over } } });
  const person = (over: Parameters<typeof decision>[0]): Partial<GateInputs> => ({ eligibility: { state: "decided", decision: decision(over) } });

  it("does not pass while any part of the issuer terms is unverified, even for an eligible person", () => {
    for (const over of [
      { status: "unverified" as const },
      { version: null },
      { review: null },
      { review: { ...REVIEW, reviewerKind: "automated" as const } },
      { review: { ...REVIEW, reviewedOn: "2026-01-01" } },
      { restrictions: { ...TERMS.restrictions, complete: false } },
      { secondaryMarket: "not-stated" as const },
      { thirdPartyOffering: "not-stated" as const },
      { outstanding: ["Something is open."] },
      { requiredChecks: [] },
    ]) {
      expect(check("G4", terms(over)), JSON.stringify(over)).toMatchObject({ outcome: "unresolved", cause: "gekko", summary: expect.stringMatching(/haven’t finished reviewing/) });
    }
    expect(check("G4", withPolicy({ issuerTerms: {} })).outcome).toBe("unresolved");
  });

  it("fails when the terms prohibit the purchase", () => {
    expect(check("G4", terms({ secondaryMarket: "prohibited" })).outcome).toBe("fail");
    expect(check("G4", terms({ thirdPartyOffering: "prohibited" })).outcome).toBe("fail");
  });

  it("verified terms never answer for the person", () => {
    for (const [state, cause] of [["not-configured", "gekko"], ["not-checked", "input"], ["unavailable", "temporary"]] as const) {
      expect(check("G4", { eligibility: { state } }), state).toMatchObject({ outcome: "unresolved", cause });
    }
  });

  it("fails for an ineligible person or a prohibited country, even while terms are unverified", () => {
    expect(check("G4", person({ outcome: "ineligible" })).outcome).toBe("fail");
    expect(check("G4", person({ jurisdiction: "US" }))).toMatchObject({ outcome: "fail", cause: "eligibility", summary: "The issuer doesn’t offer this product in your region." });
    expect(check("G4", { ...person({ jurisdiction: "US" }), ...terms({ status: "unverified" }) }).outcome).toBe("fail");
  });

  it("is unresolved for a decision that is not about this wallet, product, time, country or terms version", () => {
    for (const over of [
      { wallet: "Someone else" },
      { productId: "other" },
      { expiresAt: "2026-12-10T11:59:59Z" },
      { expiresAt: "never" },
      { verifiedAt: "2027-01-01T00:00:00Z" },
      { termsVersion: "v0" },
      { jurisdiction: "" },
      { method: "self-declared" as never },
      { outcome: "maybe" as never },
    ]) {
      expect(check("G4", person(over)).outcome, JSON.stringify(over)).toBe("unresolved");
    }
    expect(check("G4", { wallet: null }).outcome).toBe("unresolved");
  });

  it("needs every check this product asks for, and different products can ask for different ones", () => {
    expect(check("G4", person({ checksCompleted: ["residence", "sanctions"] }))).toMatchObject({ outcome: "unresolved", cause: "eligibility", summary: expect.stringMatching(/US person status/) });
    const allowlist = terms({ requiredChecks: ["wallet-allowlist"] });
    expect(check("G4", allowlist).summary).toMatch(/issuer approval of the wallet/);
    expect(check("G4", { ...allowlist, ...person({ checksCompleted: ["wallet-allowlist"] }) }).outcome).toBe("pass");
  });

  it("applies a country's extra condition", () => {
    expect(check("G4", person({ jurisdiction: "CH" })).summary).toMatch(/Professional clients only/);
    expect(check("G4", person({ jurisdiction: "CH", conditionsMetFor: ["CH"] })).outcome).toBe("pass");
  });
});

describe("G5 market price", () => {
  const listing = (over: object): Partial<GateInputs> => ({ coingecko: { ...LIVE_MATCHED, view: { ...LIVE_MATCHED.view, market: { ...LIVE_MATCHED.view.market!, ...over } } } });
  const price = orderPricePerToken(jupiterOrder, tokenState)!;

  it("works out the price per displayed token, with the multiplier, and uses the exact amount for USDC", () => {
    expect(price).toBeCloseTo(4.9 / (0.01739536 * 1.0038023030588032), 6);
    expect(orderPricePerToken({ ...jupiterOrder, inputMint: USDC_MINT, inAmount: "4900000", inUsdValue: null }, tokenState)).toBeCloseTo(price, 6);
    expect(orderPricePerToken({ ...jupiterOrder, inUsdValue: null }, tokenState)).toBeNull();
    expect(orderPricePerToken(jupiterOrder, { ...tokenState, multiplier: null })).toBeNull();
  });

  it("warns above 2% and fails above 5% over the market price", () => {
    expect(check("G5", listing({ currentPrice: price / 1.01 }))).toMatchObject({ outcome: "pass", warnings: [] });
    expect(check("G5", listing({ currentPrice: price / 1.03 }))).toMatchObject({ outcome: "pass", warnings: [expect.stringMatching(/3\.0% more/)] });
    expect(check("G5", listing({ currentPrice: price / 1.06 }))).toMatchObject({ outcome: "fail", cause: "order" });
  });

  it("does not trust a price far below the market either", () => {
    expect(check("G5", listing({ currentPrice: price / 0.9 }))).toMatchObject({ outcome: "unresolved", cause: "temporary" });
  });

  it("does not pass without a current price for this exact token, or without a quote", () => {
    for (const over of [{ currentPrice: null }, { currentPrice: 0 }, { providerStale: true }]) expect(check("G5", listing(over)).outcome, JSON.stringify(over)).toBe("unresolved");
    expect(check("G5", { coingecko: { state: "unavailable", reason: "timeout" } }).outcome).toBe("unresolved");
    expect(check("G5", { tokenState: null }).outcome).toBe("unresolved");
    expect(check("G5", { quote: null })).toMatchObject({ outcome: "unresolved", cause: "input" });
    expect(check("G5", { quote: null, quoteError: "x" })).toMatchObject({ cause: "temporary", summary: "No price is available right now. Try again shortly." });
  });

  it("shows pool figures as context only: no liquidity minimum, and volume elsewhere never matters", () => {
    for (const solanaMarket of [{ ...SOLANA_MARKET, market: { mint: AAPLX.mint, pools: [] } }, { state: "unavailable", reason: "timeout" } as const]) expect(check("G5", { solanaMarket }).outcome).toBe("pass");
    expect(check("G5", listing({ totalVolume: 0 })).outcome).toBe("pass");
    expect(check("G5").evidence.join(" ")).toMatch(/\$600,000 across 2 venues/);
  });
});

describe("G6 live order quality", () => {
  const order = (over: object, quote: object = {}): Partial<GateInputs> => ({ quote: { ...PASSING.quote!, ...quote, order: { ...jupiterOrder, ...over } } });

  it("fails a different token or amount, no output, no route or a route that does not connect", () => {
    expect(check("G6", order({}, { requestedAmount: "5" })).outcome).toBe("fail");
    expect(check("G6", order({}, { requestedInputMint: USDC_MINT })).outcome).toBe("fail");
    expect(check("G6", order({ outAmount: "0", otherAmountThreshold: "0" })).outcome).toBe("fail");
    expect(check("G6", order({ route: [] })).outcome).toBe("fail");
    expect(check("G6", order({ route: jupiterOrder.route.slice(0, 1) })).summary).toMatch(/route does not connect/);
  });

  it("fails a minimum output that the slippage setting does not explain, or an unusable slippage", () => {
    expect(check("G6", order({ otherAmountThreshold: "1" })).summary).toMatch(/minimum output is lower/);
    const out = BigInt(jupiterOrder.outAmount);
    expect(check("G6", order({ slippageBps: 50, otherAmountThreshold: ((out * BigInt(9950)) / BigInt(10_000)).toString() })).outcome).toBe("pass");
    for (const slippageBps of [-1, 0.5, 10_001]) expect(check("G6", order({ slippageBps })).outcome).toBe("fail");
  });

  it("enforces price impact, slippage, network fee and total cost limits", () => {
    expect(check("G6", order({ priceImpactPct: -2.5 })).summary).toMatch(/move the price by 2\.5%/);
    expect(check("G6", order({ slippageBps: 101 })).summary).toMatch(/move too far/);
    expect(check("G6", order({ rentFeeLamports: 5_000_001 })).summary).toMatch(/network fees/);
    expect(check("G6", order({ outUsdValue: 4.7 }))).toMatchObject({ outcome: "fail", cause: "order", summary: expect.stringMatching(/lose about 4\.1%/) });
  });

  it("warns about noticeable costs and slippage, and never counts an improvement against the buyer", () => {
    expect(check("G6", order({ priceImpactPct: 2.5 })).outcome).toBe("pass");
    expect(check("G6", order({ outUsdValue: 4.82 })).warnings).toEqual([expect.stringMatching(/cost about 1\.6%/)]);
    expect(check("G6", order({ slippageBps: 80 })).warnings).toEqual([expect.stringMatching(/0\.80% less/)]);
  });

  it("is unresolved when a value needed for a limit is missing", () => {
    expect(check("G6", order({ feeBps: null })).outcome).toBe("unresolved");
    expect(check("G6", order({ inUsdValue: null })).outcome).toBe("unresolved");
    expect(check("G6", order({ outUsdValue: null })).outcome).toBe("unresolved");
    expect(check("G6", order({ priceImpactPct: null })).outcome).not.toBe("pass");
    expect(check("G6", { quote: null, quoteError: "No route" })).toMatchObject({ outcome: "unresolved", summary: "No route" });
  });

  it("is unresolved when a token transfer fee could apply", () => {
    const fee = { epoch: 1, transferFeeBasisPoints: 100, maximumFee: 5 };
    const state = withExtension("transferFeeConfig", { olderTransferFee: fee, newerTransferFee: fee, transferFeeConfigAuthority: null, withdrawWithheldAuthority: null });
    expect(check("G6", { tokenState: state }).summary).toMatch(/transfer fee/);
    expect(check("G6", { tokenState: withExtension("transferFeeConfig", {}) }).outcome).toBe("unresolved");
  });

  it("is unresolved once the quote expires, including Jupiter's own expiry", () => {
    expect(check("G6", order({}, { receivedAtMs: NOW - 31_000 }))).toMatchObject({ outcome: "unresolved", cause: "order", summary: "This price has expired. Get a new one." });
    expect(check("G6", order({ expireAt: new Date(NOW - 1).toISOString() })).outcome).toBe("unresolved");
  });

  it("fails the real Securitize quote, which reported -100% price impact", () => {
    const quote = { order: parseJupiterOrder(JUP_QUOTE_USDC_SECURITIZE), requestedInputMint: USDC_MINT, requestedAmount: "10000000", receivedAtMs: NOW };
    const c = check("G6", { product: SECURITIZE, quote });
    expect(c).toMatchObject({ outcome: "fail" });
    expect(c.evidence.join(" ")).toMatch(/-100%/);
  });
});
