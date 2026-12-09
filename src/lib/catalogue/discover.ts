import {
  CATEGORY_LABELS,
  type AssetCategory,
  type ProductStatus,
  type TokenisedProduct,
  type UnderlyingAsset,
} from "./types";
import { describeFailure, type ProductLiveContext } from "./live-types";
import { formatUtc } from "@/lib/format";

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

/**
 * The six distinct availability states for a product (PRODUCT_SPEC.md §6.1).
 * Derived only from what has actually been checked:
 * - The first three use the live CoinGecko cross-check when available, and
 *   fall back to curated research otherwise.
 * - Onchain verification, Jupiter route and purchase checks are not
 *   implemented, so they stay "not checked" / "not run". A CoinGecko match
 *   never changes them: purchase stays blocked.
 */
export function getProductStatuses(
  product: TokenisedProduct,
  live: ProductLiveContext = { state: "not-integrated" },
): ProductStatus[] {
  const recordedOn = product.mapping.recordedOn;
  const research = (detail: string): Pick<ProductStatus, "state" | "tone" | "detail"> => ({
    state: "Recorded in research",
    tone: "recorded",
    detail,
  });
  const researchNote =
    live.state === "unavailable"
      ? ` Live check unavailable: ${describeFailure(live.reason)}`
      : live.state === "loading"
        ? " Live check loading."
        : " Not re-checked live.";

  let listing = research(`Recorded on ${recordedOn}.${researchNote}`);
  let identification = research(`Recorded on ${recordedOn}.${researchNote}`);
  let mapping: Pick<ProductStatus, "state" | "tone" | "detail"> = {
    state: "Research candidate",
    tone: "recorded",
    detail: "Listed in the curated mapping. Not approved.",
  };

  if (live.state === "live" || live.state === "stale") {
    const check = live.view.check;
    const when = formatUtc(live.fetchedAt);
    const isStale = live.state === "stale";
    if (check.status === "matched") {
      listing = isStale
        ? { state: "Confirmed earlier", tone: "recorded", detail: `Matched at ${when}. The latest live refresh failed, so this may be out of date.` }
        : { state: "Confirmed live", tone: "confirmed", detail: `Listed by CoinGecko as "${check.tokenId}". Checked ${when}.` };
      identification = isStale
        ? { state: "Confirmed earlier", tone: "recorded", detail: `CoinGecko listed it as a token tracking this underlying asset at ${when}.` }
        : { state: "Confirmed live", tone: "confirmed", detail: `CoinGecko lists it as a token tracking this underlying asset, issued by ${check.issuerName}.` };
      mapping = isStale
        ? { state: "Matched earlier", tone: "recorded", detail: `CoinGecko's Solana address equalled the curated mint at ${when}. This is not an onchain check.` }
        : { state: "Matches CoinGecko", tone: "confirmed", detail: "CoinGecko's Solana address for this token equals the curated mint exactly. This is not an onchain check." };
    } else {
      const unresolved = { state: "Unresolved", tone: "problem" as const };
      if (check.status === "mint-mismatch") {
        listing = { ...unresolved, detail: `CoinGecko lists "${check.tokenId}", but with a different Solana address.` };
        identification = { ...unresolved, detail: "Identity not confirmed because the Solana address does not match." };
        mapping = {
          state: "Mismatch",
          tone: "problem",
          detail: `CoinGecko returned ${check.returnedSolanaAddress ? `the Solana address ${check.returnedSolanaAddress}` : "no Solana address"} for this token. Live data is hidden until the mapping is reviewed.`,
        };
      } else if (check.status === "identity-mismatch") {
        listing = { ...unresolved, detail: check.reason };
        identification = { ...unresolved, detail: check.reason };
        mapping = { state: "Mismatch", tone: "problem", detail: `${check.reason} Live data is hidden until the mapping is reviewed.` };
      } else if (check.status === "not-found") {
        const detail = "CoinGecko does not list this mint or the recorded token ID for this asset.";
        listing = { state: "Not found", tone: "problem", detail };
        identification = { ...unresolved, detail };
        mapping = { ...unresolved, detail: `${detail} Live data is hidden.` };
      }
    }
  }

  return [
    { key: "coingecko-listing", label: "CoinGecko listing", ...listing },
    { key: "tokenised-identification", label: "Tokenised product identification", ...identification },
    { key: "solana-mapping", label: "Solana mint mapping", ...mapping },
    {
      key: "onchain-verification",
      label: "Onchain mint verification",
      state: "Not checked",
      tone: "unchecked",
      detail: "Gekko Studio has not verified this mint onchain yet.",
    },
    {
      key: "jupiter-route",
      label: "Live Jupiter route",
      state: "Not checked",
      tone: "unchecked",
      detail: "No live route has been requested.",
    },
    {
      key: "purchase-checks",
      label: "Purchase checks",
      state: "Not run",
      tone: "blocked",
      detail:
        "Purchasing is blocked until all required checks have run and passed.",
    },
  ];
}

/** Shortened mint for compact display; always pair with the full value. */
export function shortenAddress(address: string, edge = 4): string {
  if (address.length <= edge * 2 + 1) return address;
  return `${address.slice(0, edge)}…${address.slice(-edge)}`;
}
