import { getRecordedProducts, getUnderlyingAssets } from "@/lib/catalogue";
import { CATEGORY_LABELS, type TokenisedProduct, type UnderlyingAsset } from "@/lib/catalogue/types";
import type { ProductFacts } from "./breakdown";

/**
 * Catalogue facts for Studio groupings, built only from recorded catalogue
 * fields. A product whose underlying asset is missing from the catalogue is
 * left out rather than given a guessed asset or category.
 */
export function buildProductFacts(
  products: readonly TokenisedProduct[] = getRecordedProducts(),
  assets: readonly UnderlyingAsset[] = getUnderlyingAssets(),
): Map<string, ProductFacts> {
  const assetById = new Map(assets.map((a) => [a.id, a]));
  const facts = new Map<string, ProductFacts>();
  for (const p of products) {
    const asset = assetById.get(p.assetId);
    if (!asset) continue;
    facts.set(p.id, {
      productId: p.id,
      symbol: p.symbol,
      issuer: p.issuer,
      assetId: asset.id,
      assetName: asset.name,
      categoryId: asset.category,
      categoryLabel: CATEGORY_LABELS[asset.category],
    });
  }
  return facts;
}
