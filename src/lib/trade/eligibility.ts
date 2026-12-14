import { countryName } from "@/lib/catalogue/issuer-facts";
import type { IssuerTermsRecord } from "./issuer-terms";

/**
 * Whether one person may buy one product (the user half of purchase check
 * G4). Kept apart from the issuer-terms review: terms are reviewed once per
 * product, eligibility is decided per wallet, product and terms version.
 *
 * Issuers ask for different things, so each product lists the checks it needs
 * (IssuerTermsRecord.requiredChecks) and a decision says which ones were done.
 *
 * A decision can only come from an issuer or a verification provider. There
 * is deliberately no "self-declared" method: a checkbox, a chosen country, an
 * IP address or a quote cannot establish eligibility (PRODUCT_SPEC.md §10).
 */

export type EligibilityCheck =
  | "residence" // verified country of residence
  | "us-person" // confirmed not to be a US person, wherever they live
  | "sanctions" // screened against sanctions lists
  | "wallet-allowlist"; // the issuer has approved this wallet

export const CHECK_TEXT: Readonly<Record<EligibilityCheck, string>> = {
  residence: "country of residence",
  "us-person": "US person status",
  sanctions: "sanctions screening",
  "wallet-allowlist": "issuer approval of the wallet",
};

export interface EligibilityDecision {
  wallet: string;
  productId: string;
  /** IssuerTermsRecord.version the decision was made against. */
  termsVersion: string;
  outcome: "eligible" | "ineligible";
  method: "issuer" | "verification-provider";
  /** Who decided, e.g. the provider's name. */
  provider: string;
  /** Verified country, ISO 3166-1 alpha-2. */
  jurisdiction: string;
  /** What was actually checked. */
  checksCompleted: readonly EligibilityCheck[];
  /** Countries whose extra conditions (e.g. professional client) the provider confirmed. */
  conditionsMetFor: readonly string[];
  verifiedAt: string;
  expiresAt: string;
}

export type EligibilityState =
  /** Gekko Studio has no way to check eligibility yet. */
  | { state: "not-configured" }
  /** There is no wallet to check. */
  | { state: "not-checked" }
  /** A provider exists but did not answer. */
  | { state: "unavailable" }
  | { state: "decided"; decision: EligibilityDecision };

export interface EligibilityRequest {
  wallet: string;
  productId: string;
  termsVersion: string | null;
  requiredChecks: readonly EligibilityCheck[];
}

/** The connection point for an issuer or verification provider. None is connected. */
export interface EligibilityProvider {
  check(request: EligibilityRequest): Promise<EligibilityState>;
}

export type EligibilityCause = "eligibility" | "product" | "temporary" | "gekko" | "input";
export type EligibilityResult = { outcome: "pass" | "fail" | "unresolved"; summary: string; cause: EligibilityCause | null };

const unresolved = (summary: string, cause: EligibilityCause = "eligibility"): EligibilityResult => ({ outcome: "unresolved", summary, cause });
const fail = (summary: string): EligibilityResult => ({ outcome: "fail", summary, cause: "eligibility" });

export const REGION_NOT_OFFERED = "The issuer doesn’t offer this product in your region.";

/** Evaluate a decision against the issuer's recorded restrictions. Anything unclear is unresolved. */
export function evaluateEligibility(
  state: EligibilityState,
  ctx: { wallet: string | null; productId: string; terms: IssuerTermsRecord; nowMs: number },
): EligibilityResult {
  if (state.state === "not-configured") return unresolved("Gekko Studio can’t check who is allowed to buy yet.", "gekko");
  if (state.state === "not-checked") return unresolved("Connect a wallet so we can check whether you may buy.", "input");
  if (state.state === "unavailable") return unresolved("We couldn’t check whether you may buy right now. Try again shortly.", "temporary");
  const d = state.decision;
  if (ctx.wallet === null || d.wallet !== ctx.wallet || d.productId !== ctx.productId) {
    return unresolved("The eligibility decision is for a different wallet or product.");
  }
  if (d.method !== "issuer" && d.method !== "verification-provider") return unresolved("The eligibility decision has no accepted source.");
  const verified = Date.parse(d.verifiedAt);
  const expires = Date.parse(d.expiresAt);
  if (!Number.isFinite(verified) || !Number.isFinite(expires) || verified > ctx.nowMs) return unresolved("The eligibility decision has no valid date.");
  if (expires <= ctx.nowMs) return unresolved("Your eligibility check has expired and must be done again.");
  if (d.outcome === "ineligible") return fail("You can’t buy this product under the issuer’s rules.");
  if (d.outcome !== "eligible") return unresolved("The eligibility decision could not be read.");
  if (!/^[A-Z]{2}$/.test(d.jurisdiction)) return unresolved("Your verified country is not known.");
  if (ctx.terms.restrictions.prohibited.includes(d.jurisdiction)) return fail(REGION_NOT_OFFERED);
  if (ctx.terms.version === null || d.termsVersion !== ctx.terms.version) {
    return unresolved("The issuer’s terms changed after your eligibility was checked.");
  }
  const missing = ctx.terms.requiredChecks.filter((c) => !d.checksCompleted.includes(c));
  if (missing.length > 0) return unresolved(`Still to be checked for you: ${missing.map((c) => CHECK_TEXT[c]).join(", ")}.`);
  const condition = ctx.terms.restrictions.conditional.find((c) => c.jurisdiction === d.jurisdiction);
  if (condition && !d.conditionsMetFor.includes(d.jurisdiction)) {
    return unresolved(`In ${countryName(d.jurisdiction)} there is an extra condition that is not confirmed for you: ${condition.condition}.`);
  }
  return { outcome: "pass", summary: `Eligibility confirmed by ${d.provider}.`, cause: null };
}
