/**
 * Application-owned catalogue models. The UI uses these types, never raw
 * provider responses. Underlying assets and tokenised products are separate
 * types on purpose: a product's market price is not the underlying asset's
 * price (PRODUCT_SPEC.md §6.2).
 */

export type AssetCategory = "stocks" | "etfs" | "commodities";

export const CATEGORY_LABELS: Record<AssetCategory, string> = {
  stocks: "Stocks",
  etfs: "ETFs",
  commodities: "Commodities",
};

/** The traditional asset a tokenised product gives exposure to. */
export interface UnderlyingAsset {
  id: string;
  /** Short familiar name, e.g. "Apple". */
  name: string;
  /** Full identity, e.g. "Apple Inc. common stock". */
  identity: string;
  /** Ticker or code of the underlying asset, e.g. "AAPL" or "XAU". */
  ticker: string;
  /** Where the ticker comes from, e.g. "Nasdaq" or "ISO 4217 code". */
  tickerContext: string;
  category: AssetCategory;
  /**
   * CoinGecko RWA link for live data. Absent = live integration not enabled
   * for this asset yet (the asset stays on curated data only).
   */
  coingecko?: {
    /** RWA ID from GET /rwas/list, e.g. "apple". */
    rwaId: string;
  };
  /**
   * Plain-language caution shown beside product prices when they are not
   * directly comparable (for example gold tokens with different units).
   */
  priceNote?: string;
}

/**
 * How a product-to-mint mapping is known.
 * - "research-candidate": recorded in project research; not verified by the
 *   app against live CoinGecko data or onchain state.
 */
export type MappingStatus = "research-candidate";

/** A tokenised product representing an underlying asset on Solana. */
export interface TokenisedProduct {
  id: string;
  assetId: string;
  /** Product symbol as recorded in research, e.g. "AAPLx". */
  symbol: string;
  issuer: string;
  network: "solana";
  /** Solana mint address (base58). */
  mint: string;
  mapping: {
    status: MappingStatus;
    source: string;
    /** ISO date the mapping was recorded. */
    recordedOn: string;
  };
  /**
   * CoinGecko identity recorded from GET /rwas/{rwaId}?tokens=true. Each
   * request re-checks it: the live token whose Solana address equals `mint`
   * exactly must have this token ID and issuer ID, or the product is
   * reported as a mismatch and no live data is shown for it.
   */
  coingecko?: {
    /** CoinGecko token ID (also a coin ID), e.g. "apple-xstock". */
    tokenId: string;
    /** CoinGecko issuer ID, e.g. "xstocks-ecosystem". */
    issuerId: string;
    /** ISO date the IDs were recorded from the API response. */
    recordedOn: string;
  };
}

/** One entry of the six distinct availability states (PRODUCT_SPEC.md §6.1). */
export type StatusTone =
  | "confirmed" // checked live against CoinGecko and matched
  | "recorded" // known from curated research only
  | "unchecked" // not checked
  | "problem" // checked and did not match, or could not be resolved
  | "blocked"; // purchase blocked

export interface ProductStatus {
  key:
    | "coingecko-listing"
    | "tokenised-identification"
    | "solana-mapping"
    | "onchain-verification"
    | "jupiter-route"
    | "purchase-checks";
  /** Neutral name of the check, never phrased as an outcome. */
  label: string;
  /** Short visible state, e.g. "Not run". */
  state: string;
  tone: StatusTone;
  detail: string;
}
