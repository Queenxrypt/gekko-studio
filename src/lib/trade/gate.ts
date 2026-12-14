import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { getIssuerTerms } from "./issuer-terms";
import type { JupiterOrder } from "./jupiter";
import { secondsFromMultiplierChange } from "./scaled";
import { freshness, QUOTE_TTL_MS } from "./swap-input";
import type { TokenState } from "./token-state";

/**
 * Purchase gate G1-G6 (PRODUCT_SPEC.md §10). Pure and browser-safe: the
 * Trade screen uses it to explain the state, and the server order/execute
 * routes run it again on freshly read data before any transaction is built
 * or submitted. Unknown or failed results block purchase.
 */

export type CheckOutcome = "pass" | "fail" | "unresolved";
export type CheckId = "G1" | "G2" | "G3" | "G4" | "G5" | "G6";

export interface GateCheck {
  id: CheckId;
  name: string;
  outcome: CheckOutcome;
  /** One plain-language sentence on the result. */
  summary: string;
  /** Facts gathered for this check, shown under the summary. */
  evidence: string[];
}

export interface GateResult {
  checks: GateCheck[];
  /** True only when every check passed. */
  purchaseAllowed: boolean;
  blockers: GateCheck[];
}

/**
 * What has been explicitly approved. The shipped policy approves nothing:
 * no mapping has been reviewed, no token behaviour accepted and no market or
 * order threshold agreed (PRODUCT_SPEC.md §10: thresholds stay provisional
 * until tested and explicitly approved).
 */
export interface PurchasePolicy {
  /** Product IDs whose curated mapping has been reviewed and approved. */
  approvedMappings: readonly string[];
  /**
   * Product IDs for which issuer terms AND this user's eligibility have been
   * verified from authoritative sources. Must stay empty: Gekko Studio has no
   * way to verify an individual user's eligibility (a self-attestation would
   * not establish it). It exists so the pass path can be tested.
   */
  eligibilityVerifiedFor: readonly string[];
  /** Token behaviour finding keys accepted for purchase. */
  approvedTokenBehaviours: readonly string[];
  /** Research caution window around a scheduled multiplier change (seconds). */
  multiplierCautionSeconds: number;
  /** Token state older than this must be re-read (ms). */
  tokenStateMaxAgeMs: number;
  marketQuality: { minVolume24hUsd: number } | null;
  orderQuality: { maxPriceImpactPct: number } | null;
}

export const PURCHASE_POLICY: PurchasePolicy = {
  approvedMappings: [],
  eligibilityVerifiedFor: [],
  approvedTokenBehaviours: [],
  multiplierCautionSeconds: 30 * 60,
  tokenStateMaxAgeMs: 60_000,
  marketQuality: null,
  orderQuality: null,
};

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
  quote: QuoteEvidence | null;
  /** Plain-language reason the latest quote failed, if it did. */
  quoteError: string | null;
  nowMs: number;
  policy?: PurchasePolicy;
}

export type FindingSeverity = "info" | "review" | "blocks";

export interface TokenFinding {
  key: string;
  severity: FindingSeverity;
  text: string;
}

const KNOWN_INFO_EXTENSIONS = new Set(["metadataPointer", "tokenMetadata", "confidentialTransferMint"]);

/** Plain-language findings about a mint's program, authorities and extensions. */
export function describeTokenBehaviour(token: TokenState): TokenFinding[] {
  const findings: TokenFinding[] = [];
  findings.push({
    key: "program",
    severity: "info",
    text: token.program === "token-2022" ? "Uses the Token-2022 program." : "Uses the original SPL Token program.",
  });
  if (!token.isInitialized) findings.push({ key: "not-initialized", severity: "blocks", text: "The mint is not initialised." });
  if (token.mintAuthority) findings.push({ key: "mint-authority", severity: "info", text: "The issuer can create new tokens (mint authority set)." });
  if (token.freezeAuthority) {
    findings.push({ key: "freeze-authority", severity: "review", text: "The issuer can freeze individual token accounts." });
  }
  for (const ext of token.extensions) {
    switch (ext.name) {
      case "permanentDelegate":
        findings.push({ key: "permanent-delegate", severity: "review", text: "A permanent delegate can move or burn tokens from any holder’s account." });
        break;
      case "transferHook":
        findings.push(
          typeof ext.state.programId === "string"
            ? { key: "transfer-hook-active", severity: "review", text: "Every transfer also runs a separate transfer-hook program." }
            : { key: "transfer-hook-inactive", severity: "info", text: "A transfer hook is configured but has no program set, so it does nothing now." },
        );
        break;
      case "pausableConfig":
        findings.push(
          ext.state.paused === true
            ? { key: "paused", severity: "blocks", text: "Transfers are paused by the issuer right now." }
            : { key: "pausable", severity: "review", text: "The issuer can pause all transfers. Not paused at this read." },
        );
        break;
      case "defaultAccountState":
        findings.push(
          ext.state.accountState === "frozen"
            ? { key: "default-frozen", severity: "blocks", text: "New token accounts start frozen. Tokens received could not be moved until the issuer unfreezes the account." }
            : { key: "default-initialized", severity: "info", text: "New token accounts start usable (not frozen)." },
        );
        break;
      case "scaledUiAmountConfig":
        findings.push({
          key: "scaled-ui-amount",
          severity: "info",
          text: `Displayed amounts are raw amounts times a multiplier (currently ${token.multiplier ?? "unknown"}). Gekko Studio applies it.`,
        });
        break;
      case "nonTransferable":
        findings.push({ key: "non-transferable", severity: "blocks", text: "The token cannot be transferred." });
        break;
      default:
        if (KNOWN_INFO_EXTENSIONS.has(ext.name)) {
          findings.push({
            key: ext.name,
            severity: "info",
            text:
              ext.name === "confidentialTransferMint"
                ? "Confidential transfers are configured. Ordinary transfers are unaffected."
                : "Token name and symbol are stored on the mint.",
          });
        } else {
          findings.push({ key: `unknown:${ext.name}`, severity: "review", text: `Extension “${ext.name}” is not recognised by Gekko Studio.` });
        }
    }
  }
  return findings;
}

function check(id: CheckId, name: string, outcome: CheckOutcome, summary: string, evidence: string[] = []): GateCheck {
  return { id, name, outcome, summary, evidence };
}

function g1(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const name = "Mint identity";
  const evidence: string[] = [];
  const cg = inputs.coingecko;
  const listed = cg.state === "live" && cg.view.check.status === "matched";
  if (cg.state === "live" || cg.state === "stale") {
    const status = cg.view.check.status;
    evidence.push(
      status === "matched"
        ? cg.state === "live"
          ? "CoinGecko lists this exact mint for this product and issuer."
          : "CoinGecko matched this mint earlier; the latest refresh failed."
        : "CoinGecko’s data did not match the curated mint.",
    );
    if (status !== "matched") return check("G1", name, "fail", "CoinGecko’s data does not match the curated mint.", evidence);
  } else {
    evidence.push("CoinGecko identity check not available right now.");
  }
  if (inputs.tokenState) evidence.push(`The mint exists onchain (${inputs.tokenState.program === "token-2022" ? "Token-2022" : "SPL Token"}).`);
  else evidence.push("The mint could not be read onchain.");
  if (!policy.approvedMappings.includes(inputs.product.id)) {
    evidence.push(`Mapping status: ${inputs.product.mapping.status === "research-candidate" ? "research candidate" : inputs.product.mapping.status}.`);
    return check("G1", name, "unresolved", "The curated mapping has not been reviewed and approved.", evidence);
  }
  if (!listed || !inputs.tokenState) return check("G1", name, "unresolved", "Identity could not be confirmed live.", evidence);
  return check("G1", name, "pass", "Mapping approved, CoinGecko matches and the mint exists onchain.", evidence);
}

function g2(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const name = "Token behaviour";
  const token = inputs.tokenState;
  if (!token) return check("G2", name, "unresolved", "The mint could not be read, so its behaviour is unknown.");
  const findings = describeTokenBehaviour(token);
  const blocking = findings.filter((f) => f.severity === "blocks");
  if (blocking.length > 0) return check("G2", name, "fail", blocking[0].text, findings.map((f) => f.text));
  const needsReview = findings.filter((f) => f.severity === "review" && !policy.approvedTokenBehaviours.includes(f.key));
  if (needsReview.length > 0) {
    return check(
      "G2",
      name,
      "unresolved",
      `${needsReview.length} issuer control${needsReview.length === 1 ? "" : "s"} need${needsReview.length === 1 ? "s" : ""} an approved review before purchase.`,
      findings.map((f) => f.text),
    );
  }
  return check("G2", name, "pass", "Program and extensions inspected; nothing unreviewed.", findings.map((f) => f.text));
}

function g3(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const name = "Live token state";
  const token = inputs.tokenState;
  if (!token) return check("G3", name, "unresolved", "Current token state could not be read.");
  const evidence = [`Read at slot ${token.slot.toLocaleString("en-US")}.`];
  if (token.multiplier) evidence.push(`Active multiplier ${token.multiplier}, chosen with the Solana clock from the same read.`);
  if (!token.isInitialized) return check("G3", name, "fail", "The mint is not initialised.", evidence);
  if (token.paused) return check("G3", name, "fail", "Transfers are paused right now.", evidence);
  evidence.push("Transfers are not paused.");
  const age = inputs.nowMs - Date.parse(token.readAt);
  if (!Number.isFinite(age) || age > policy.tokenStateMaxAgeMs) {
    return check("G3", name, "unresolved", "The token state is out of date and must be read again.", evidence);
  }
  if (token.scaledUi) {
    const gap = secondsFromMultiplierChange(token.scaledUi, token.unixTimestamp);
    if (gap !== null && gap <= policy.multiplierCautionSeconds) {
      return check("G3", name, "unresolved", "A multiplier change is scheduled within 30 minutes of now. Wait until it has settled.", evidence);
    }
  }
  const user = inputs.userAccount;
  switch (user.state) {
    case "no-wallet":
      return check("G3", name, "unresolved", "Connect a wallet so your own token account can be checked.", evidence);
    case "unavailable":
      return check("G3", name, "unresolved", "Your token account could not be read.", evidence);
    case "exists":
      if (user.frozen) return check("G3", name, "fail", "Your token account for this product is frozen.", evidence);
      evidence.push("Your token account exists and is not frozen.");
      break;
    case "none":
      if (token.defaultAccountState === "frozen") {
        return check("G3", name, "fail", "A new token account for you would start frozen.", evidence);
      }
      evidence.push("You have no token account yet; a new one would start usable.");
      break;
  }
  return check("G3", name, "pass", "Token state is current and nothing blocks your account.", evidence);
}

function g4(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const name = "Issuer terms and your eligibility";
  const terms = getIssuerTerms(inputs.product.id);
  const evidence = terms
    ? [terms.researchNote, terms.reviewedOn ? `Last reviewed ${terms.reviewedOn}.` : "Issuer terms not reviewed yet."]
    : ["No issuer terms are recorded."];
  if (terms && policy.eligibilityVerifiedFor.includes(inputs.product.id)) {
    return check("G4", name, "pass", "Issuer terms and eligibility were verified from authoritative sources.", evidence);
  }
  evidence.push("Gekko Studio cannot verify your eligibility. A checkbox or a quote would not establish it.");
  return check(
    "G4",
    name,
    "unresolved",
    "The issuer’s current terms and whether you may buy have not been verified.",
    evidence,
  );
}

function g5(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const name = "Market quality";
  const cg = inputs.coingecko;
  const volume = cg.state === "live" && cg.view.market ? cg.view.market.totalVolume : null;
  const evidence = [
    volume === null ? "24h trading volume: not available." : `24h trading volume (CoinGecko, all networks): $${Math.round(volume).toLocaleString("en-US")}.`,
    inputs.quote ? "A live Jupiter route exists for the current amount." : "No live route checked yet.",
  ];
  if (!policy.marketQuality) {
    return check("G5", name, "unresolved", "No market-quality thresholds have been approved yet.", evidence);
  }
  if (volume === null) return check("G5", name, "unresolved", "Market data is incomplete.", evidence);
  if (volume < policy.marketQuality.minVolume24hUsd) return check("G5", name, "fail", "Trading volume is below the approved minimum.", evidence);
  return check("G5", name, "pass", "Market data meets the approved thresholds.", evidence);
}

/** Structural problems that make a quote unusable regardless of thresholds. */
export function orderProblems(q: QuoteEvidence, outputMint: string): string[] {
  const o = q.order;
  const problems: string[] = [];
  if (o.inputMint !== q.requestedInputMint || o.outputMint !== outputMint) problems.push("The quote is for different tokens than requested.");
  if (o.inAmount !== q.requestedAmount) problems.push("The quote is for a different amount than requested.");
  if (BigInt(o.outAmount) <= BigInt(0)) problems.push("The quote returns nothing.");
  if (BigInt(o.otherAmountThreshold) > BigInt(o.outAmount)) problems.push("The minimum output is larger than the expected output.");
  if (o.route.length === 0) problems.push("The quote has no route.");
  if (o.priceImpactPct === null) problems.push("Jupiter did not report a price impact.");
  else if (o.priceImpactPct <= -100 || o.priceImpactPct >= 100) {
    problems.push(`Jupiter reported a price impact of ${o.priceImpactPct}%, which is not a usable value.`);
  }
  return problems;
}

function g6(inputs: GateInputs, policy: PurchasePolicy): GateCheck {
  const name = "Live order quality";
  const q = inputs.quote;
  if (!q) {
    return check("G6", name, "unresolved", inputs.quoteError ?? "No live quote for the current amount yet.");
  }
  if (freshness(q.receivedAtMs, inputs.nowMs, QUOTE_TTL_MS, q.order.expireAt).state === "expired") {
    return check("G6", name, "unresolved", "The latest quote has expired.");
  }
  const problems = orderProblems(q, inputs.product.mint);
  if (problems.length > 0) return check("G6", name, "fail", problems[0], problems);
  const impact = q.order.priceImpactPct as number;
  const evidence = [`Price impact ${impact.toFixed(4)}%.`, `Route through ${q.order.route.map((s) => s.label).join(" → ")}.`];
  if (!policy.orderQuality) {
    return check("G6", name, "unresolved", "The quote looks well formed, but no price-impact limit has been approved.", evidence);
  }
  if (Math.abs(impact) > policy.orderQuality.maxPriceImpactPct) {
    return check("G6", name, "fail", "Price impact is above the approved limit.", evidence);
  }
  return check("G6", name, "pass", "The quote is current, well formed and within approved limits.", evidence);
}

export function evaluateGate(inputs: GateInputs): GateResult {
  const policy = inputs.policy ?? PURCHASE_POLICY;
  const checks = [g1(inputs, policy), g2(inputs, policy), g3(inputs, policy), g4(inputs, policy), g5(inputs, policy), g6(inputs, policy)];
  const blockers = checks.filter((c) => c.outcome !== "pass");
  return { checks, purchaseAllowed: blockers.length === 0, blockers };
}
