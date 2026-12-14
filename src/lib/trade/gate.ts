import { issuerFacts, KNOWN_AUTHORITIES, POWER_TEXT, type PowerKey } from "@/lib/catalogue/issuer-facts";
import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import { catalogueDecision } from "@/lib/catalogue/status";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { highestTransferFeeBps, readTokenControls } from "./controls";
import { parseExactDecimal } from "./decimal";
import { evaluateEligibility, type EligibilityState } from "./eligibility";
import { termsProblems } from "./issuer-terms";
import type { JupiterOrder } from "./jupiter";
import { isReleased, PURCHASE_POLICY, type PurchasePolicy } from "./policy";
import { secondsFromMultiplierChange } from "./scaled";
import { summariseSolanaMarket, type SolanaMarketContext } from "./solana-market";
import { freshness, QUOTE_TTL_MS } from "./swap-input";
import type { TokenState } from "./token-state";
import { INPUT_TOKENS } from "./tokens";

/**
 * Purchase gate G1-G6 (PRODUCT_SPEC.md §10). Pure and browser-safe: the
 * Trade screen uses it to explain the state, and the server order/execute
 * routes run it again on freshly read data before any transaction is built
 * or submitted. Unknown or failed results block a purchase.
 *
 * Every check that does not pass names its cause, so the screen can tell a
 * rule of the product apart from something Gekko Studio has not built yet.
 */

export type CheckOutcome = "pass" | "fail" | "unresolved";
export type CheckId = "G1" | "G2" | "G3" | "G4" | "G5" | "G6";

/**
 * Why a check does not pass:
 * - product: something about the product itself, the same for every buyer.
 * - eligibility: this person or wallet is not allowed, or not confirmed.
 * - temporary: data, route or network problem that can clear by itself.
 * - order: this exact order is not good enough. Another one might be.
 * - gekko: something Gekko Studio has not finished. Not the product's fault.
 * - input: waiting for the user, e.g. to connect a wallet.
 */
export type BlockCause = "product" | "eligibility" | "temporary" | "order" | "gekko" | "input";

/**
 * The purchase status of all six checks together.
 * - "blocked": at least one check failed.
 * - "unresolved": none failed, but at least one is not confirmed.
 * - "eligible": all six passed.
 */
export type PurchaseStatus = "blocked" | "unresolved" | "eligible";

export interface GateCheck {
  id: CheckId;
  name: string;
  outcome: CheckOutcome;
  /** One plain-language sentence on the result. */
  summary: string;
  /** Null only when the check passed. */
  cause: BlockCause | null;
  /** Things the buyer must be told even when the check passes. */
  warnings: string[];
  /** Facts gathered for this check, shown under the summary. */
  evidence: string[];
}

export interface GateResult {
  checks: GateCheck[];
  status: PurchaseStatus;
  /** Whether purchases are switched on for this product (policy.ts). */
  released: boolean;
  /** True only when every check passed AND the product is released. */
  purchaseAllowed: boolean;
  blockers: GateCheck[];
}

export type UserAccountState =
  | { state: "no-wallet" }
  | { state: "unavailable" }
  | { state: "none" }
  | { state: "exists"; frozen: boolean };

export interface QuoteEvidence {
  order: JupiterOrder;
  requestedInputMint: string;
  requestedAmount: string;
  receivedAtMs: number;
}

export interface GateInputs {
  product: TokenisedProduct;
  coingecko: ProductLiveContext;
  tokenState: TokenState | null;
  userAccount: UserAccountState;
  /** Connected wallet the eligibility decision must belong to. */
  wallet: string | null;
  eligibility: EligibilityState;
  solanaMarket: SolanaMarketContext;
  quote: QuoteEvidence | null;
  /** Plain-language reason the latest quote failed, if it did. */
  quoteError: string | null;
  nowMs: number;
  policy?: PurchasePolicy;
}

/** Small differences between the server's and the reader's clock are not treated as bad data. */
const CLOCK_TOLERANCE_MS = 5_000;

export const APPROVED_WALLETS_ONLY = "Only issuer-approved wallets can hold this product.";
export const NO_PRICE = "No price is available right now. Try again shortly.";

/** Builds results for one check, so evidence and warnings gathered so far always travel with the outcome. */
function checker(id: CheckId, name: string) {
  const evidence: string[] = [];
  const warnings: string[] = [];
  const result = (outcome: CheckOutcome, cause: BlockCause | null, summary: string): GateCheck => ({ id, name, outcome, summary, cause, warnings, evidence });
  return {
    evidence,
    warnings,
    pass: (summary: string) => result("pass", null, summary),
    fail: (cause: BlockCause, summary: string) => result("fail", cause, summary),
    unresolved: (cause: BlockCause, summary: string) => result("unresolved", cause, summary),
  };
}

const NOT_LISTED_TEXT = {
  "under-research": "We’re still checking this product.",
  restricted: APPROVED_WALLETS_ONLY,
  dormant: "This product isn’t being traded right now.",
} as const;

/** G1: the exact token, confirmed by the issuer, CoinGecko and the chain. Automatic, with no manual approval. */
function g1({ product, coingecko: cg, tokenState }: GateInputs): GateCheck {
  const c = checker("G1", "Right token");
  const { mintSource } = issuerFacts(product);
  c.evidence.push(mintSource ? `The issuer publishes this address (${mintSource.title}).` : "Gekko Studio has not recorded an issuer source for this address.");
  const onchain = tokenState !== null && tokenState.mint === product.mint;
  c.evidence.push(onchain ? `The token exists on Solana (${tokenState.program === "token-2022" ? "Token-2022" : "SPL Token"}).` : "The token could not be read on Solana.");
  if (cg.state === "live" || cg.state === "stale") {
    if (cg.view.check.status !== "matched") {
      c.evidence.push("CoinGecko’s data does not match this address.");
      return c.fail("product", "CoinGecko’s details for this token don’t match ours.");
    }
    c.evidence.push(cg.state === "live" ? "CoinGecko lists the same address for this product and issuer." : "CoinGecko matched this address earlier. The latest check failed.");
  } else c.evidence.push("CoinGecko’s listing could not be checked.");

  const { status } = catalogueDecision(product.id);
  if (status !== "listed") return c.unresolved("product", NOT_LISTED_TEXT[status]);
  if (!mintSource) return c.unresolved("product", "This token’s address isn’t confirmed by its issuer.");
  if (cg.state !== "live" || !onchain) return c.unresolved("temporary", "We couldn’t confirm this token right now. Try again shortly.");
  return c.pass("The issuer, CoinGecko and the Solana network agree on this token.");
}

/** G2: what the token and its issuer can do. Powers are disclosed. Anything harmful, unknown or changed stops the purchase. */
function g2({ product, tokenState: token }: GateInputs): GateCheck {
  const c = checker("G2", "What the issuer can do");
  if (!token || token.mint !== product.mint) return c.unresolved("temporary", "We couldn’t read this token’s settings right now.");
  const controls = readTokenControls(token);
  const disclosed: readonly string[] = issuerFacts(product).powers;
  const known = KNOWN_AUTHORITIES[product.issuer] ?? {};
  let changed = false;
  for (const control of controls) {
    const line = `${control.text}${control.authority ? ` Held by ${control.authority}.` : ""}`;
    if (!c.evidence.includes(line)) c.evidence.push(line);
    if (control.severity !== "disclose") continue;
    const power = control.key as PowerKey;
    if (!disclosed.includes(power)) changed = true;
    else c.warnings.push(POWER_TEXT[power].replace(/^Can /, "The issuer can "));
    if (known[power] !== undefined && known[power] !== control.authority) changed = true;
  }
  const blocking = controls.find((x) => x.severity === "blocks" && x.key !== "paused"); // a pause is live state: G3
  if (blocking) return c.fail("product", blocking.text);
  const unknown = controls.find((x) => x.severity === "unknown");
  if (unknown) return c.unresolved(unknown.key === "transfer-hook-active" ? "gekko" : "product", unknown.text);
  if (changed) return c.unresolved("product", "The issuer’s powers over this token have changed since we last checked them.");
  return c.pass("The issuer’s powers over this token are known and shown to you.");
}

/** G3: the token and this wallet's own account, right now. */
function g3(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const c = checker("G3", "Token and wallet status");
  const token = inputs.tokenState;
  if (!token || token.mint !== inputs.product.mint) return c.unresolved("temporary", "We couldn’t read this token’s current status.");
  c.evidence.push(`Read at slot ${token.slot.toLocaleString("en-US")}.`);
  if (token.multiplier) c.evidence.push(`Active multiplier ${token.multiplier}, chosen with the Solana clock from the same read.`);
  if (!token.isInitialized) return c.fail("product", "This token isn’t set up on Solana.");
  if (token.paused) return c.fail("temporary", "The issuer has paused transfers of this product for now.");
  c.evidence.push("Transfers are not paused.");
  const age = inputs.nowMs - Date.parse(token.readAt);
  if (!Number.isFinite(age) || age > policy.tokenStateMaxAgeMs || age < -CLOCK_TOLERANCE_MS) {
    return c.unresolved("temporary", "The token’s status is out of date and must be read again.");
  }
  if (token.scaledUi) {
    const gap = secondsFromMultiplierChange(token.scaledUi, token.unixTimestamp);
    if (gap !== null && gap <= policy.multiplierCautionSeconds) {
      return c.unresolved("temporary", "The issuer is updating how token amounts are shown. Try again in about 30 minutes.");
    }
  }
  const startsFrozen = token.defaultAccountState === "frozen";
  switch (inputs.userAccount.state) {
    case "no-wallet":
      return startsFrozen ? c.fail("product", APPROVED_WALLETS_ONLY) : c.unresolved("input", "Connect a wallet to continue.");
    case "unavailable":
      return c.unresolved("temporary", "We couldn’t read your wallet’s account for this token.");
    case "exists":
      if (inputs.userAccount.frozen) return c.fail(startsFrozen ? "product" : "eligibility", startsFrozen ? APPROVED_WALLETS_ONLY : "The issuer has frozen your account for this product.");
      c.evidence.push("Your token account exists and is not frozen.");
      break;
    case "none":
      if (startsFrozen) return c.fail("product", APPROVED_WALLETS_ONLY);
      c.evidence.push("You have no account for this token yet. A new one would start usable.");
      break;
  }
  return c.pass("The token is active and nothing blocks your wallet.");
}

/** G4: the issuer's terms, and whether this person may buy. Two separate questions: one never answers the other. */
function g4(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const c = checker("G4", "Issuer terms and who can buy");
  const terms = Object.hasOwn(policy.issuerTerms, inputs.product.id) ? policy.issuerTerms[inputs.product.id] : null;
  if (!terms) return c.unresolved("gekko", "We haven’t reviewed this issuer’s terms yet.");
  const open = termsProblems(terms, inputs.nowMs, policy.evidenceMaxAgeDays);
  const person = evaluateEligibility(inputs.eligibility, { wallet: inputs.wallet, productId: inputs.product.id, terms, nowMs: inputs.nowMs });
  c.evidence.push(
    terms.researchNote,
    terms.review ? `Issuer material last read ${terms.review.reviewedOn}${terms.review.reviewerKind === "human" ? ` by ${terms.review.reviewer}` : " (research only, not a completed review)"}.` : "Issuer terms not reviewed yet.",
    `Issuer terms: ${open.length === 0 ? "verified" : `not verified (${open.join("; ")})`}.`,
    `You: ${person.summary}`,
    "A checkbox, your location or a quote would not establish eligibility.",
  );
  if (terms.secondaryMarket === "prohibited" || terms.thirdPartyOffering === "prohibited") return c.fail("product", "The issuer’s terms don’t allow this product to be bought here.");
  if (person.outcome === "fail") return c.fail("eligibility", person.summary);
  if (open.length > 0) return c.unresolved("gekko", "We haven’t finished reviewing this issuer’s terms.");
  if (person.outcome === "unresolved") return c.unresolved(person.cause ?? "gekko", person.summary);
  return c.pass(person.summary);
}

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

/** USD paid per token as wallets show it (raw amount x active multiplier), which is how CoinGecko prices these tokens. */
export function orderPricePerToken(order: JupiterOrder, token: TokenState): number | null {
  const paid = order.inputMint === INPUT_TOKENS.usdc.mint ? Number(order.inAmount) / 10 ** INPUT_TOKENS.usdc.decimals : order.inUsdValue;
  if (paid === null || !(paid > 0)) return null;
  if (token.scaledUi && (token.multiplier === null || !parseExactDecimal(token.multiplier))) return null;
  const tokens = (Number(order.outAmount) / 10 ** token.decimals) * (token.multiplier === null ? 1 : Number(token.multiplier));
  return tokens > 0 ? paid / tokens : null;
}

/**
 * G5: is the price on offer in line with the market? Judged on this exact
 * order. Pool size and volume are shown for context only: there is no blanket
 * liquidity minimum, and volume on other networks is never used.
 */
function g5(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const c = checker("G5", "Market price");
  const { coingecko: cg, solanaMarket: sm, quote, tokenState: token, product } = inputs;
  const market = sm.state === "live" && sm.market.mint === product.mint ? summariseSolanaMarket(sm.market) : null;
  if (market) {
    c.evidence.push(
      market.liquidityUsd === null ? "Solana pool liquidity: not available." : `Solana pool liquidity: ${usd(market.liquidityUsd)} across ${market.venues.size} venue${market.venues.size === 1 ? "" : "s"}.`,
      market.volume24hUsd === null ? "Solana 24h volume: not available." : `Solana 24h volume: ${usd(market.volume24hUsd)}.`,
      "Pool figures are for context. Some routes don’t use pools.",
    );
  } else c.evidence.push("Solana pool data: not available.");

  if (!quote) return c.unresolved(inputs.quoteError ? "temporary" : "input", inputs.quoteError ? NO_PRICE : "Enter an amount to see a price.");
  if (!token || token.mint !== product.mint) return c.unresolved("temporary", "We couldn’t work out the price per token right now.");
  const listing = cg.state === "live" && cg.view.check.status === "matched" ? cg.view.market : null;
  if (!listing || listing.providerStale || listing.currentPrice === null || !(listing.currentPrice > 0)) {
    return c.unresolved("temporary", "There is no current market price to compare this order with.");
  }
  const price = orderPricePerToken(quote.order, token);
  if (price === null) return c.unresolved("temporary", "We couldn’t work out the price per token right now.");
  const gap = ((price - listing.currentPrice) / listing.currentPrice) * 100;
  c.evidence.push(`This order works out at $${price.toFixed(2)} per token. CoinGecko’s price for this token is $${listing.currentPrice.toFixed(2)} (${gap >= 0 ? "+" : "−"}${Math.abs(gap).toFixed(2)}%).`);
  const { priceGapMaxPct, priceGapWarnPct } = policy.order;
  if (gap > priceGapMaxPct) return c.fail("order", `This order costs ${gap.toFixed(1)}% more than the token’s market price.`);
  // Much cheaper than the market usually means one of the two prices is wrong.
  if (!(gap >= -priceGapMaxPct)) return c.unresolved("temporary", "This order’s price is too far from the token’s market price to trust.");
  if (gap > priceGapWarnPct) c.warnings.push(`This order costs ${gap.toFixed(1)}% more than the token’s market price.`);
  return c.pass("The price is in line with the token’s market price.");
}

/** Structural problems that make a quote unusable regardless of limits. */
export function orderProblems(q: QuoteEvidence, outputMint: string): string[] {
  const o = q.order;
  const problems: string[] = [];
  if (o.inputMint !== q.requestedInputMint || o.outputMint !== outputMint) problems.push("The quote is for different tokens than requested.");
  if (o.inAmount !== q.requestedAmount) problems.push("The quote is for a different amount than requested.");
  if (BigInt(o.outAmount) <= BigInt(0)) problems.push("The quote returns nothing.");
  if (BigInt(o.otherAmountThreshold) > BigInt(o.outAmount)) problems.push("The minimum output is larger than the expected output.");
  else if (!Number.isInteger(o.slippageBps) || o.slippageBps < 0 || o.slippageBps > 10_000) problems.push("The slippage limit is not a usable value.");
  // Highest whole amount the slippage setting lets the minimum fall to, less one base unit for rounding.
  else if (BigInt(o.otherAmountThreshold) + BigInt(1) < (BigInt(o.outAmount) * BigInt(10_000 - o.slippageBps)) / BigInt(10_000)) {
    problems.push("The minimum output is lower than the slippage setting allows.");
  }
  if (o.route.length === 0) problems.push("The quote has no route.");
  else if (!o.route.some((s) => s.inputMint === q.requestedInputMint) || !o.route.some((s) => s.outputMint === outputMint)) {
    problems.push("The route does not connect the requested tokens.");
  }
  if (o.priceImpactPct === null) problems.push("Jupiter did not report a price impact.");
  else if (o.priceImpactPct <= -100 || o.priceImpactPct >= 100) {
    problems.push(`Jupiter reported a price impact of ${o.priceImpactPct}%, which is not a usable value.`);
  }
  return problems;
}

/** G6: this exact order: fresh, well formed, and not too expensive. */
function g6(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const c = checker("G6", "This order");
  const q = inputs.quote;
  if (!q) return c.unresolved(inputs.quoteError ? "temporary" : "input", inputs.quoteError ?? "Enter an amount to see a price.");
  if (freshness(q.receivedAtMs, inputs.nowMs, QUOTE_TTL_MS, q.order.expireAt).state === "expired") return c.unresolved("order", "This price has expired. Get a new one.");
  const problems = orderProblems(q, inputs.product.mint);
  if (problems.length > 0) {
    c.evidence.push(...problems);
    return c.fail("order", problems[0]);
  }
  const o = q.order;
  // Negative means the price moves against the buyer, positive is an improvement.
  const impact = Math.max(0, -(o.priceImpactPct as number));
  const networkFee = o.signatureFeeLamports + o.prioritizationFeeLamports + o.rentFeeLamports;
  const cost = o.inUsdValue !== null && o.outUsdValue !== null && o.inUsdValue > 0 ? ((o.inUsdValue - o.outUsdValue) / o.inUsdValue) * 100 : null;
  c.evidence.push(
    `Price impact ${(o.priceImpactPct as number).toFixed(4)}%.`,
    `Slippage limit ${(o.slippageBps / 100).toFixed(2)}%.`,
    o.feeBps === null ? "Jupiter fee: not reported." : `Jupiter fee ${(o.feeBps / 100).toFixed(2)}%.`,
    cost === null ? "Value paid against value received: not available." : `Value received compared with value paid: ${cost > 0 ? "−" : "+"}${Math.abs(cost).toFixed(2)}%.`,
    `Route through ${o.route.map((s) => s.label).join(" → ")}.`,
    "The limits used here are Gekko Studio’s own.",
  );
  const limits = policy.order;
  if (impact > limits.priceImpactMaxPct) return c.fail("order", `An order this size would move the price by ${impact.toFixed(1)}%. Try a smaller amount.`);
  if (o.slippageBps > limits.slippageMaxBps) return c.fail("order", "This order lets the price move too far before it cancels.");
  if (networkFee > limits.networkFeeMaxLamports) return c.fail("order", "Solana network fees are unusually high right now.");
  if (cost !== null && cost > limits.totalCostMaxPct) return c.fail("order", `You would lose about ${cost.toFixed(1)}% in fees and price. That’s too much.`);
  if (o.feeBps === null || o.feeBps < 0) return c.unresolved("order", "The fee for this order was not reported.");
  if (cost === null) return c.unresolved("order", "We couldn’t compare what you pay with what you would receive.");
  const transferFee = inputs.tokenState ? highestTransferFeeBps(inputs.tokenState) : null;
  if (transferFee === null) return c.unresolved("temporary", "We couldn’t read whether this token charges a transfer fee.");
  if (transferFee > 0) return c.unresolved("gekko", "This token charges a transfer fee, which Gekko Studio can’t show correctly yet.");
  if (cost > limits.totalCostWarnPct) c.warnings.push(`Fees and price differences cost about ${cost.toFixed(1)}% on this order.`);
  if (o.slippageBps > limits.slippageWarnBps) c.warnings.push(`You could receive up to ${(o.slippageBps / 100).toFixed(2)}% less than shown before the swap cancels.`);
  return c.pass("The order is current, complete and within Gekko Studio’s limits.");
}

export function evaluateGate(inputs: GateInputs): GateResult {
  const policy = inputs.policy ?? PURCHASE_POLICY;
  const checks = [g1(inputs), g2(inputs), g3(inputs, policy), g4(inputs, policy), g5(inputs, policy), g6(inputs, policy)];
  const blockers = checks.filter((c) => c.outcome !== "pass");
  const status: PurchaseStatus = blockers.length === 0 ? "eligible" : blockers.some((c) => c.outcome === "fail") ? "blocked" : "unresolved";
  const released = isReleased(inputs.product.id, policy);
  return { checks, status, released, purchaseAllowed: status === "eligible" && released, blockers };
}

/** G1-G4 do not depend on an order, so they must pass before Jupiter is asked for one. */
export function passesBeforeOrder(gate: GateResult): boolean {
  return gate.released && gate.checks.filter((c) => c.id !== "G5" && c.id !== "G6").every((c) => c.outcome === "pass");
}
