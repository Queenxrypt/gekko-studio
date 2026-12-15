import { NOT_AVAILABLE_YET } from "./buy-status";
import { isReleased, PURCHASE_POLICY, type PurchasePolicy } from "./policy";

export interface ReleaseNotice {
  /** How many of these products the release switch covers. */
  released: "none" | "some" | "all";
  title: string;
  detail: string;
}

/**
 * One line about buying for an asset's page and the top of Trade, read from the same release
 * switch the purchase checks use. It decides nothing: even a released product
 * still has to pass every check in Trade.
 */
export function releaseNotice(productIds: readonly string[], policy: PurchasePolicy = PURCHASE_POLICY): ReleaseNotice {
  const count = productIds.filter((id) => isReleased(id, policy)).length;
  if (count === 0) {
    return {
      released: "none",
      title: NOT_AVAILABLE_YET,
      detail: "Being listed isn’t purchase approval or a recommendation.",
    };
  }
  const all = count === productIds.length;
  return {
    released: all ? "all" : "some",
    title: all ? `Gekko is open for buying ${count === 1 ? "this product" : "these products"}.` : `Gekko is open for buying ${count} of these ${productIds.length} products.`,
    detail: "That doesn’t mean you can buy. Each order is checked in Trade, and the issuer decides who may hold its token.",
  };
}
