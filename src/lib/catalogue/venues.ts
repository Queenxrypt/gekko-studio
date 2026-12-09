import type { Fetched } from "@/lib/coingecko/errors";
import type { RwaTickers } from "@/lib/coingecko/rwa";
import type { RwaTicker } from "@/lib/coingecko/validate";
import type { AssetLiveView, AssetVenueView, VenueMarket } from "./live-types";
import { LAST_GOOD_MAX_AGE_MS } from "./mapping-check";

/**
 * Pure logic: attribute CoinGecko tickers to curated products.
 *
 * A ticker belongs to a product only when the product's identity already
 * matched CoinGecko by exact Solana mint (see mapping-check.ts) and the
 * ticker's `coin_id` equals that product's CoinGecko token ID exactly.
 * Tickers are never attributed by symbol, name or address. Tickers for
 * tokens that are not in the catalogue are ignored.
 *
 * CoinGecko returns DEX addresses uppercased, which loses base58 case, so
 * addresses are not used to infer a network. Venues are shown without one.
 */

/** Product ID -> CoinGecko token ID, for products whose identity matched. */
export function matchedTokensByProduct(live: AssetLiveView): Map<string, string> {
  const out = new Map<string, string>();
  if (live.state !== "live" && live.state !== "stale") return out;
  for (const view of Object.values(live.products)) {
    if (view.check.status === "matched") out.set(view.productId, view.check.tokenId);
  }
  return out;
}

function toVenueMarket(t: RwaTicker): VenueMarket {
  return {
    venueId: t.venueId,
    venueName: t.venueName,
    pair: `${t.base}/${t.target}`,
    lastUsd: t.lastUsd,
    volumeUsd: t.volumeUsd,
    bidAskSpreadPercentage: t.bidAskSpreadPercentage,
    costToMoveUpUsd: t.costToMoveUpUsd,
    costToMoveDownUsd: t.costToMoveDownUsd,
    lastTradedAt: t.lastTradedAt,
    isStale: t.isStale,
    isAnomaly: t.isAnomaly,
    tradeUrl: t.tradeUrl,
  };
}

/**
 * @param matched product ID -> token ID (from matchedTokensByProduct)
 * @param result  tickers request result, or null when there was nothing to request
 */
export function composeVenueView(
  rwaId: string,
  matched: ReadonlyMap<string, string>,
  result: Fetched<RwaTickers> | null,
  fallbackFetchedAt: string,
): AssetVenueView {
  if (result && !result.ok) {
    return { state: "unavailable", failedAt: result.failedAt, reason: result.failure.kind };
  }
  const byProduct: Record<string, VenueMarket[]> = {};
  for (const [productId, tokenId] of matched) {
    byProduct[productId] = result
      ? result.data.tickers.filter((t) => t.coinId === tokenId).map(toVenueMarket)
      : [];
  }
  return {
    state: "live",
    rwaId,
    fetchedAt: result ? result.fetchedAt : fallbackFetchedAt,
    byProduct,
    truncated: result ? result.data.truncated : false,
  };
}

export interface VenueLastGood {
  view: Extract<AssetVenueView, { state: "live" }>;
  storedAtMs: number;
}

/** Same stale policy as market data: reuse the last good result for up to LAST_GOOD_MAX_AGE_MS. */
export function applyVenueFallback(
  view: AssetVenueView,
  lastGood: VenueLastGood | undefined,
  nowMs: number,
): AssetVenueView {
  if (view.state !== "unavailable") return view;
  if (!lastGood || nowMs - lastGood.storedAtMs > LAST_GOOD_MAX_AGE_MS) return view;
  return { ...lastGood.view, state: "stale", failedAt: view.failedAt, reason: view.reason };
}
