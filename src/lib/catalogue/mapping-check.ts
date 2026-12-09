import type { Fetched } from "@/lib/coingecko/errors";
import type { CoinMarket, RwaDetail } from "@/lib/coingecko/validate";
import type {
  AssetLiveSummary,
  AssetLiveView,
  MappingCheck,
  MarketView,
  ProductLiveView,
} from "./live-types";
import type { TokenisedProduct } from "./types";

/**
 * Pure logic: cross-check curated products against CoinGecko and compose the
 * live view. No I/O, no clock reads (time is passed in), fully unit-tested.
 */

/** CoinGecko asset platform ID for Solana, as returned in `platforms`. */
export const SOLANA_PLATFORM = "solana";

/** A CoinGecko price whose own last update is older than this, relative to fetch time, is marked stale. */
export const PROVIDER_STALE_AFTER_MS = 30 * 60 * 1000;

/** How long a last successful result may be shown (as stale) after live refreshes fail. */
export const LAST_GOOD_MAX_AGE_MS = 6 * 60 * 60 * 1000;

/**
 * Match by exact Solana address (case-sensitive string equality, no
 * trimming), then require the recorded token ID and issuer ID. Names and
 * tickers are never used to match.
 */
export function checkProductMapping(product: TokenisedProduct, rwa: RwaDetail): MappingCheck {
  const link = product.coingecko;
  if (!link) return { status: "not-linked" };

  const byMint = rwa.tokens.filter((t) => t.platforms[SOLANA_PLATFORM] === product.mint);
  if (byMint.length > 1) {
    return {
      status: "identity-mismatch",
      reason: "CoinGecko lists more than one token with this Solana address.",
      tokenId: null,
    };
  }

  if (byMint.length === 1) {
    const token = byMint[0];
    if (token.id !== link.tokenId) {
      return {
        status: "identity-mismatch",
        reason: `CoinGecko lists this Solana address under token ID "${token.id}", not the recorded "${link.tokenId}".`,
        tokenId: token.id,
      };
    }
    if (!token.issuer) {
      return {
        status: "identity-mismatch",
        reason: "CoinGecko returned no issuer for this token.",
        tokenId: token.id,
      };
    }
    if (token.issuer.id !== link.issuerId) {
      return {
        status: "identity-mismatch",
        reason: `CoinGecko lists the issuer as "${token.issuer.id}", not the recorded "${link.issuerId}".`,
        tokenId: token.id,
      };
    }
    return {
      status: "matched",
      tokenId: token.id,
      tokenName: token.name,
      issuerId: token.issuer.id,
      issuerName: token.issuer.name,
      networkCount: Object.keys(token.platforms).length,
    };
  }

  const byId = rwa.tokens.find((t) => t.id === link.tokenId);
  if (byId) {
    return {
      status: "mint-mismatch",
      tokenId: byId.id,
      returnedSolanaAddress: byId.platforms[SOLANA_PLATFORM] ?? null,
    };
  }
  return { status: "not-found" };
}

/** Token IDs of matched products, sorted (stable cache key for /coins/markets). */
export function matchedTokenIds(products: readonly TokenisedProduct[], rwa: RwaDetail): string[] {
  return products
    .map((p) => checkProductMapping(p, rwa))
    .flatMap((c) => (c.status === "matched" ? [c.tokenId] : []))
    .sort();
}

function toMarketView(market: CoinMarket, fetchedAt: string): MarketView {
  const updated = market.lastUpdated ? Date.parse(market.lastUpdated) : NaN;
  const fetched = Date.parse(fetchedAt);
  return {
    currentPrice: market.currentPrice,
    priceChangePercentage24h: market.priceChangePercentage24h,
    marketCap: market.marketCap,
    totalVolume: market.totalVolume,
    high24h: market.high24h,
    low24h: market.low24h,
    lastUpdated: market.lastUpdated,
    providerStale:
      Number.isNaN(updated) || fetched - updated > PROVIDER_STALE_AFTER_MS,
  };
}

export function composeLiveView(
  rwaId: string,
  products: readonly TokenisedProduct[],
  rwaResult: Fetched<RwaDetail>,
  marketsResult: Fetched<CoinMarket[]> | null,
): AssetLiveView {
  if (!rwaResult.ok) {
    return { state: "unavailable", rwaId, failedAt: rwaResult.failedAt, reason: rwaResult.failure.kind };
  }
  const rwa = rwaResult.data;
  const marketsById = new Map(
    marketsResult?.ok ? marketsResult.data.map((m) => [m.id, m] as const) : [],
  );

  const views: Record<string, ProductLiveView> = {};
  for (const product of products) {
    const check = checkProductMapping(product, rwa);
    let market: MarketView | null = null;
    let marketNote: string | null = null;
    if (check.status === "matched") {
      const row = marketsById.get(check.tokenId);
      if (marketsResult?.ok && row) {
        market = toMarketView(row, marketsResult.fetchedAt);
      } else if (marketsResult?.ok) {
        marketNote = "CoinGecko returned no market data for this token.";
      } else {
        marketNote = "Live market data could not be loaded.";
      }
    }
    views[product.id] = { productId: product.id, check, market, marketNote };
  }

  const curatedMints = new Set(products.map((p) => p.mint));
  const unmappedSolanaTokens = rwa.tokens
    .filter((t) => t.platforms[SOLANA_PLATFORM] && !curatedMints.has(t.platforms[SOLANA_PLATFORM]))
    .map((t) => ({ tokenId: t.id, tokenName: t.name, issuerName: t.issuer?.name ?? null }));

  return {
    state: "live",
    rwaId,
    fetchedAt: rwaResult.fetchedAt,
    products: views,
    unmappedSolanaTokens,
    marketFailure: marketsResult && !marketsResult.ok ? marketsResult.failure.kind : null,
  };
}

export interface LastGood {
  view: Extract<AssetLiveView, { state: "live" }>;
  storedAtMs: number;
}

/**
 * When live data is unavailable, fall back to the last successful view if it
 * is recent enough, clearly marked stale. Otherwise stay unavailable, and
 * the UI shows curated research data only.
 */
export function applyFallback(
  view: AssetLiveView,
  lastGood: LastGood | undefined,
  nowMs: number,
): AssetLiveView {
  if (view.state !== "unavailable") return view;
  if (!lastGood || nowMs - lastGood.storedAtMs > LAST_GOOD_MAX_AGE_MS) return view;
  return { ...lastGood.view, state: "stale", failedAt: view.failedAt, reason: view.reason };
}

export function summariseLiveView(view: AssetLiveView, productCount: number): AssetLiveSummary {
  if (view.state === "not-integrated") return { state: view.state, matched: 0, total: productCount, at: null };
  if (view.state === "unavailable") return { state: view.state, matched: 0, total: productCount, at: view.failedAt };
  const matched = Object.values(view.products).filter((p) => p.check.status === "matched").length;
  return { state: view.state, matched, total: productCount, at: view.fetchedAt };
}
