import "server-only";

import type { Fetched } from "@/lib/coingecko/errors";
import type { CoinMarket, RwaDetail } from "@/lib/coingecko/validate";
import type { AssetLiveView } from "./live-types";
import { applyFallback, composeLiveView, matchedTokenIds, type LastGood } from "./mapping-check";
import type { TokenisedProduct, UnderlyingAsset } from "./types";

/**
 * Orchestrates live CoinGecko data for one asset with injected dependencies,
 * so it can be tested without Next.js or the network:
 * 1. Fetch the RWA with its tokens.
 * 2. Cross-check every curated product by exact Solana mint.
 * 3. Fetch market data only for matched products.
 * 4. Remember the last successful view; reuse it (marked stale) if a later
 *    refresh fails, for at most LAST_GOOD_MAX_AGE_MS.
 */

export interface LiveServiceDeps {
  getRwaDetail: (rwaId: string) => Promise<Fetched<RwaDetail>>;
  getCoinMarkets: (coinIds: readonly string[]) => Promise<Fetched<CoinMarket[]>>;
  now: () => number;
  /** Per-process memory of the last successful view per asset. */
  lastGood: Map<string, LastGood>;
}

export function createLiveService(deps: LiveServiceDeps) {
  return async function getAssetLiveView(
    asset: UnderlyingAsset,
    products: readonly TokenisedProduct[],
  ): Promise<AssetLiveView> {
    const rwaId = asset.coingecko?.rwaId;
    if (!rwaId) return { state: "not-integrated" };

    const rwa = await deps.getRwaDetail(rwaId);
    const ids = rwa.ok ? matchedTokenIds(products, rwa.data) : [];
    const markets = ids.length > 0 ? await deps.getCoinMarkets(ids) : null;

    const view = composeLiveView(rwaId, products, rwa, markets);
    if (view.state === "live") {
      deps.lastGood.set(asset.id, { view, storedAtMs: deps.now() });
      return view;
    }
    return applyFallback(view, deps.lastGood.get(asset.id), deps.now());
  };
}
