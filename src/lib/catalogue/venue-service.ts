import "server-only";

import type { Fetched } from "@/lib/coingecko/errors";
import type { RwaTickers } from "@/lib/coingecko/rwa";
import type { AssetLiveView, AssetVenueView } from "./live-types";
import type { UnderlyingAsset } from "./types";
import {
  applyVenueFallback,
  composeVenueView,
  matchedTokensByProduct,
  type VenueLastGood,
} from "./venues";

/**
 * Trading venues for one asset, with injected dependencies for tests.
 * Runs after the live identity check: venues are only read for products
 * whose identity matched, and tickers are requested only if any did.
 */

export interface VenueServiceDeps {
  getRwaTickers: (rwaId: string) => Promise<Fetched<RwaTickers>>;
  now: () => number;
  lastGood: Map<string, VenueLastGood>;
}

export function createVenueService(deps: VenueServiceDeps) {
  return async function getAssetVenueView(
    asset: UnderlyingAsset,
    live: AssetLiveView,
  ): Promise<AssetVenueView> {
    const rwaId = asset.coingecko?.rwaId;
    if (!rwaId || live.state === "not-integrated") return { state: "not-integrated" };
    if (live.state === "unavailable") {
      return { state: "unavailable", failedAt: live.failedAt, reason: live.reason };
    }

    const matched = matchedTokensByProduct(live);
    const result = matched.size > 0 ? await deps.getRwaTickers(rwaId) : null;
    const view = composeVenueView(rwaId, matched, result, live.fetchedAt);
    if (view.state === "live") {
      if (result) deps.lastGood.set(asset.id, { view, storedAtMs: deps.now() });
      return view;
    }
    return applyVenueFallback(view, deps.lastGood.get(asset.id), deps.now());
  };
}
