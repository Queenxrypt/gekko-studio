import type { CoinGeckoErrorKind } from "@/lib/coingecko/errors";

/**
 * Serializable view of live CoinGecko data for one underlying asset.
 * Browser-safe: plain data only, no API access. Produced on the server by
 * live.server.ts and passed to components as props.
 */

/** Result of cross-checking one curated product against CoinGecko. */
export type MappingCheck =
  | {
      /** Exactly one CoinGecko token has this Solana address, and its token ID and issuer ID equal the recorded ones. */
      status: "matched";
      tokenId: string;
      tokenName: string;
      issuerId: string;
      issuerName: string;
      /** Number of asset platforms CoinGecko lists for this token. */
      networkCount: number;
    }
  | {
      /** The recorded token exists but its Solana address differs or is missing. */
      status: "mint-mismatch";
      tokenId: string;
      returnedSolanaAddress: string | null;
    }
  | {
      /** A token has this Solana address, but its token or issuer identity differs, or the address is ambiguous. */
      status: "identity-mismatch";
      reason: string;
      tokenId: string | null;
    }
  | { /** Neither the mint nor the recorded token ID is in the response. */ status: "not-found" }
  | { /** No CoinGecko identity recorded for this product. */ status: "not-linked" };

/** Per-token market data in USD, only for matched products. */
export interface MarketView {
  currentPrice: number | null;
  priceChangePercentage24h: number | null;
  marketCap: number | null;
  totalVolume: number | null;
  high24h: number | null;
  low24h: number | null;
  /** CoinGecko's own last-updated time for this token. */
  lastUpdated: string | null;
  /** True when CoinGecko's last update was long before we fetched it. */
  providerStale: boolean;
}

export interface ProductLiveView {
  productId: string;
  check: MappingCheck;
  market: MarketView | null;
  /** Why market is null for a matched product, if it is. */
  marketNote: string | null;
}

export interface UnmappedSolanaToken {
  tokenId: string;
  tokenName: string;
  issuerName: string | null;
}

interface LiveData {
  rwaId: string;
  /** When the RWA response was fetched from CoinGecko. */
  fetchedAt: string;
  products: Record<string, ProductLiveView>;
  /** CoinGecko Solana tokens for this RWA that are not in the curated mapping. Not added automatically. */
  unmappedSolanaTokens: UnmappedSolanaToken[];
  /** Set when the RWA check worked but the market request failed. */
  marketFailure: CoinGeckoErrorKind | null;
}

export type AssetLiveView =
  | { state: "not-integrated" }
  | ({ state: "live" } & LiveData)
  | ({
      /** Live refresh failed; showing the last successful result. */
      state: "stale";
      failedAt: string;
      reason: CoinGeckoErrorKind;
    } & LiveData)
  | { state: "unavailable"; rwaId: string; failedAt: string; reason: CoinGeckoErrorKind };

/**
 * The tokenised market price of one asset: CoinGecko's combined price of every
 * token that tracks it, on every network. It is NOT the price of the share,
 * fund or metal itself, so it is always labelled TOKENISED_PRICE_LABEL.
 */
export interface AssetPrice {
  priceUsd: number;
  change24hPct: number | null;
  /** True when the figure is older than usual: the refresh failed or CoinGecko's own update is late. */
  stale: boolean;
  /** CoinGecko's own last-updated time, or when it was fetched. */
  at: string;
}

export const TOKENISED_PRICE_LABEL = "Tokenised market price";

/** Plain-language reason, never containing secrets or raw provider text. */
export function describeFailure(kind: CoinGeckoErrorKind): string {
  switch (kind) {
    case "missing-key":
      return "CoinGecko access is not configured on the server.";
    case "auth":
      return "CoinGecko rejected the server's API credentials.";
    case "forbidden":
      return "This CoinGecko data is not available on the current API plan.";
    case "rate-limited":
      return "CoinGecko's rate limit was reached. Data will refresh shortly.";
    case "server":
      return "CoinGecko is having problems right now.";
    case "timeout":
      return "CoinGecko took too long to respond.";
    case "network":
      return "CoinGecko could not be reached.";
    case "bad-request":
      return "CoinGecko rejected the request.";
    case "malformed":
      return "CoinGecko returned data in an unexpected format, so it was not used.";
  }
}

/** Live state for a single product card. */
export type ProductLiveContext =
  | { state: "loading" }
  | { state: "not-integrated" }
  | { state: "unavailable"; reason: CoinGeckoErrorKind }
  | { state: "live"; fetchedAt: string; view: ProductLiveView }
  | { state: "stale"; fetchedAt: string; failedAt: string; reason: CoinGeckoErrorKind; view: ProductLiveView };

export function productLiveContext(
  asset: AssetLiveView | null,
  productId: string,
): ProductLiveContext {
  if (asset === null) return { state: "loading" };
  if (asset.state === "not-integrated") return asset;
  if (asset.state === "unavailable") return { state: "unavailable", reason: asset.reason };
  const view = asset.products[productId];
  if (!view) return { state: "not-integrated" };
  if (asset.state === "live") return { state: "live", fetchedAt: asset.fetchedAt, view };
  return { state: "stale", fetchedAt: asset.fetchedAt, failedAt: asset.failedAt, reason: asset.reason, view };
}

// ---------- Trading venues (GET /rwas/{id}/tickers) ----------

/**
 * One market for one product, as CoinGecko returns it. Attributed to the
 * product only by exact CoinGecko token ID (`coin_id`). CoinGecko returns no
 * network for a venue, so no network is claimed: venues can be on any
 * network CoinGecko tracks for the token, or a centralised exchange.
 */
export interface VenueMarket {
  venueId: string;
  venueName: string;
  /** e.g. "AAPLX/USDC", symbols as CoinGecko returns them. */
  pair: string;
  lastUsd: number | null;
  volumeUsd: number | null;
  bidAskSpreadPercentage: number | null;
  /** USD needed to move the price 2% up / down (order book depth). */
  costToMoveUpUsd: number | null;
  costToMoveDownUsd: number | null;
  lastTradedAt: string | null;
  /** CoinGecko's own flags. Null when CoinGecko did not return the flag. */
  isStale: boolean | null;
  isAnomaly: boolean | null;
  tradeUrl: string | null;
}

interface VenueData {
  rwaId: string;
  fetchedAt: string;
  /** Product ID -> its venues, in CoinGecko's order (by volume, descending). Matched products only. */
  byProduct: Record<string, VenueMarket[]>;
  /** True if not every page of tickers was read. */
  truncated: boolean;
}

export type AssetVenueView =
  | { state: "not-integrated" }
  | ({ state: "live" } & VenueData)
  | ({ state: "stale"; failedAt: string; reason: CoinGeckoErrorKind } & VenueData)
  | { state: "unavailable"; failedAt: string; reason: CoinGeckoErrorKind };
