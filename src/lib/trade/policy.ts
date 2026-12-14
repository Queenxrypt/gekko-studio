import { ISSUER_TERMS, type IssuerTermsRecord } from "./issuer-terms";

/**
 * The purchase policy: limits, reviewed issuer terms and the release switch.
 * As shipped it lets nobody buy anything: the switch is off, no issuer terms
 * have been verified by a person and no eligibility provider is connected.
 * Each of those blocks a purchase on its own.
 */

/**
 * G5 and G6 limits, applied to the exact order the user would sign.
 * PROPOSED Gekko Studio policy. Nobody outside the project requires these
 * numbers, and they have not been confirmed for a release.
 */
export interface OrderLimits {
  /** Largest gap between the order's price per token and CoinGecko's price for the same token. */
  priceGapWarnPct: number;
  priceGapMaxPct: number;
  /** Drop in value caused by the order's own size. Improvements never count against an order. */
  priceImpactMaxPct: number;
  /** Everything lost between the value paid and the value received. */
  totalCostWarnPct: number;
  totalCostMaxPct: number;
  slippageWarnBps: number;
  slippageMaxBps: number;
  /** Signature, priority and account rent together. */
  networkFeeMaxLamports: number;
}

/** Which products may be bought at all. Product by product, so a release can start small. */
export interface ReleaseSwitch {
  enabled: boolean;
  productIds: readonly string[];
}

export interface PurchasePolicy {
  release: ReleaseSwitch;
  issuerTerms: Readonly<Record<string, IssuerTermsRecord>>;
  /** Issuer-terms reviews older than this no longer count. */
  evidenceMaxAgeDays: number;
  /** Caution window around a scheduled multiplier change (seconds). */
  multiplierCautionSeconds: number;
  /** Token state older than this must be re-read (ms). */
  tokenStateMaxAgeMs: number;
  order: OrderLimits;
}

export const PURCHASE_POLICY: PurchasePolicy = {
  release: { enabled: false, productIds: [] },
  issuerTerms: ISSUER_TERMS,
  evidenceMaxAgeDays: 90,
  multiplierCautionSeconds: 30 * 60,
  tokenStateMaxAgeMs: 60_000,
  order: {
    priceGapWarnPct: 2,
    priceGapMaxPct: 5,
    priceImpactMaxPct: 2,
    totalCostWarnPct: 1,
    totalCostMaxPct: 3,
    slippageWarnBps: 50,
    slippageMaxBps: 100,
    networkFeeMaxLamports: 5_000_000,
  },
};

/** True only when purchases are switched on for this exact product. */
export function isReleased(productId: string, policy: PurchasePolicy = PURCHASE_POLICY): boolean {
  return policy.release.enabled === true && policy.release.productIds.includes(productId);
}
