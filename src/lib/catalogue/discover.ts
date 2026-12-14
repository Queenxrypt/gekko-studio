import {
  CATEGORY_LABELS,
  type AssetCategory,
  type TokenisedProduct,
  type UnderlyingAsset,
} from "./types";

export type CategoryFilter = "all" | AssetCategory;

export const CATEGORY_FILTERS: readonly { id: CategoryFilter; label: string }[] =
  [
    { id: "all", label: "All" },
    { id: "stocks", label: CATEGORY_LABELS.stocks },
    { id: "etfs", label: CATEGORY_LABELS.etfs },
    { id: "commodities", label: CATEGORY_LABELS.commodities },
  ];

/** An asset with its mapped Solana products and derived counts. */
export interface AssetSummary {
  asset: UnderlyingAsset;
  products: readonly TokenisedProduct[];
  /** Number of mapped Solana products. 0 means none mapped yet. */
  productCount: number;
  /** Number of distinct issuers among the mapped products. */
  issuerCount: number;
}

export function summariseAssets(
  assets: readonly UnderlyingAsset[],
  products: readonly TokenisedProduct[],
): AssetSummary[] {
  return assets.map((asset) => {
    // Only Solana representations belong in the active marketplace.
    const own = products.filter(
      (p) => p.assetId === asset.id && p.network === "solana",
    );
    return {
      asset,
      products: own,
      productCount: own.length,
      issuerCount: new Set(own.map((p) => p.issuer.toLowerCase())).size,
    };
  });
}

function normalise(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function searchableText(summary: AssetSummary): string {
  const { asset, products } = summary;
  return normalise(
    [
      asset.name,
      asset.identity,
      asset.description,
      asset.ticker,
      CATEGORY_LABELS[asset.category],
      ...products.flatMap((p) => [p.symbol, p.issuer, `${p.issuer} ${p.symbol}`]),
    ].join(" \u0000 "),
  );
}

/**
 * Search and category filter applied together.
 * Every whitespace-separated term of the query must match the asset's name,
 * identity, ticker, category label, or a mapped product's symbol or issuer.
 */
export function filterAssets(
  summaries: readonly AssetSummary[],
  { query, category }: { query: string; category: CategoryFilter },
): AssetSummary[] {
  const terms = normalise(query).split(/\s+/).filter(Boolean);
  return summaries.filter((summary) => {
    if (category !== "all" && summary.asset.category !== category) return false;
    if (terms.length === 0) return true;
    const haystack = searchableText(summary);
    return terms.every((term) => haystack.includes(term));
  });
}

/** Result counts per category filter for the current query. */
export function countByCategory(
  summaries: readonly AssetSummary[],
  query: string,
): Record<CategoryFilter, number> {
  const counts = { all: 0, stocks: 0, etfs: 0, commodities: 0 };
  for (const summary of filterAssets(summaries, { query, category: "all" })) {
    counts.all += 1;
    counts[summary.asset.category] += 1;
  }
  return counts;
}
