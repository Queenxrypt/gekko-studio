import type { TokenisedProduct } from "./types";

/**
 * Whether a recorded product appears in Discover, Compare, Studio and the
 * Trade picker (PRODUCT_SPEC.md §6.1). This is a discovery decision only. It
 * never says a product is suitable or that anyone can buy it: the purchase
 * checks (lib/trade/gate.ts) decide that separately.
 *
 * - listed: passes the five discovery rules D1-D5 below.
 * - under-research: something about the product itself is still unresolved.
 * - restricted: a confirmed restriction keeps ordinary wallets from holding it.
 * - dormant: correctly identified, but nobody is trading it.
 *
 * Products that are not listed stay in the catalogue records. They are still
 * recognised in wallets, saved plans and direct links.
 *
 * Discovery rules:
 *   D1 the issuer itself publishes this exact Solana address;
 *   D2 CoinGecko lists the same address, token and issuer;
 *   D3 the mint is initialised and has supply;
 *   D4 it is not in an excluded category (pre-IPO, leveraged or inverse);
 *   D5 at least one priced onchain swap was found in the last 7 days. This is
 *      a usefulness rule of Gekko Studio's own, not a safety test.
 * status.test.ts checks every product against the recorded evidence.
 */
export type CatalogueStatus = "listed" | "under-research" | "restricted" | "dormant";

export interface CatalogueDecision {
  status: CatalogueStatus;
  /** Internal reason. Null for listed products. */
  reason: string | null;
}

export const STATUS_EVIDENCE_FILE = "docs/research/catalogue-review-2026-12-14.json";
export const STATUS_REVIEWED_ON = "2026-12-14";

const APPROVED_WALLETS_ONLY =
  "New token accounts start frozen, so only wallets the issuer approves can hold it. Securitize’s own pages say the same: an approved wallet, after identity checks. Securitize publishes this address, which doesn’t change that rule.";
const NO_TRADING = "The issuer publishes this address, but supply is below one token and no priced swap or Jupiter route was found.";

/** Every recorded product that is not listed, with its reason. */
export const NOT_LISTED: Readonly<Record<string, CatalogueDecision & { reason: string }>> = {
  "gold-matrixdock-xaum": {
    status: "under-research",
    reason: "No issuer page that could be read states this Solana address, and the issuer’s terms could not be read.",
  },
  "gold-vnx-vnxau": {
    status: "under-research",
    reason: "The issuer says it does not offer VNXAU to the public. Public purchase availability must be clarified with VNX first.",
  },
  ...Object.fromEntries(
    [
      "alphabet-class-a-securitize-googl",
      "amazon-securitize-amzn",
      "apple-securitize-aapl",
      "circle-internet-group-securitize-crcl",
      "meta-platforms-securitize-meta",
      "microsoft-securitize-msft",
      "nvidia-securitize-nvda",
      "palantir-technologies-securitize-pltr",
      "tesla-securitize-tsla",
    ].map((id) => [id, { status: "restricted" as const, reason: APPROVED_WALLETS_ONLY }]),
  ),
  "coinbase-backpack-coin": { status: "dormant", reason: NO_TRADING },
  "palantir-technologies-backpack-pltr": { status: "dormant", reason: NO_TRADING },
};

export function catalogueDecision(productId: string): CatalogueDecision {
  return Object.hasOwn(NOT_LISTED, productId) ? NOT_LISTED[productId] : { status: "listed", reason: null };
}

export function isListed(product: Pick<TokenisedProduct, "id">): boolean {
  return catalogueDecision(product.id).status === "listed";
}
