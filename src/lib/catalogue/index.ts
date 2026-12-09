import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import { summariseAssets, type AssetSummary } from "./discover";
import type { TokenisedProduct, UnderlyingAsset } from "./types";

/**
 * Data access for Discover. Screens call these functions instead of reading
 * catalogue constants directly, so Milestone 2 can swap in the server-side
 * CoinGecko client without changing the UI.
 */
export function getAssetSummaries(): AssetSummary[] {
  return summariseAssets(UNDERLYING_ASSETS, TOKENISED_PRODUCTS);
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

/** Every catalogue product of one underlying asset (any number, including none). */
export function getProductsForAsset(assetId: string): TokenisedProduct[] {
  return TOKENISED_PRODUCTS.filter((p) => p.assetId === assetId);
}

export function getAllProducts(): readonly TokenisedProduct[] {
  return TOKENISED_PRODUCTS;
}
