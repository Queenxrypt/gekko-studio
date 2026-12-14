import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import { summariseAssets, type AssetSummary } from "./discover";
import { isListed } from "./status";
import type { TokenisedProduct, UnderlyingAsset } from "./types";

/**
 * Data access for the catalogue. Two sets on purpose (status.ts):
 * - "listed" products are the ones to offer for discovery;
 * - "recorded" products are all of them, so a token in a wallet, a saved plan
 *   or a direct link is still recognised after it leaves the listing.
 */
const LISTED_PRODUCTS: readonly TokenisedProduct[] = TOKENISED_PRODUCTS.filter(isListed);

/** Assets with their listed products. */
export function getAssetSummaries(): AssetSummary[] {
  return summariseAssets(UNDERLYING_ASSETS, LISTED_PRODUCTS);
}

export function getAssetSummary(assetId: string): AssetSummary | undefined {
  return getAssetSummaries().find((s) => s.asset.id === assetId);
}

export function getProductsByIds(ids: readonly string[]): TokenisedProduct[] {
  const byId = new Map(TOKENISED_PRODUCTS.map((p) => [p.id, p]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export function getAssetName(assetId: string): string | undefined {
  return UNDERLYING_ASSETS.find((a) => a.id === assetId)?.name;
}

export const KNOWN_PRODUCT_IDS: ReadonlySet<string> = new Set(
  TOKENISED_PRODUCTS.map((p) => p.id),
);

const ASSET_ID_BY_PRODUCT: ReadonlyMap<string, string> = new Map(
  TOKENISED_PRODUCTS.map((p) => [p.id, p.assetId]),
);

/** Underlying asset ID of a catalogue product, or undefined if unknown. */
export function getProductAssetId(productId: string): string | undefined {
  return ASSET_ID_BY_PRODUCT.get(productId);
}

export function getUnderlyingAssets(): readonly UnderlyingAsset[] {
  return UNDERLYING_ASSETS;
}

/** Every recorded product of one underlying asset, listed or not. */
export function getRecordedProductsForAsset(assetId: string): TokenisedProduct[] {
  return TOKENISED_PRODUCTS.filter((p) => p.assetId === assetId);
}

export function getListedProducts(): readonly TokenisedProduct[] {
  return LISTED_PRODUCTS;
}

export function getRecordedProducts(): readonly TokenisedProduct[] {
  return TOKENISED_PRODUCTS;
}
