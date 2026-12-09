import "server-only";

import { connection } from "next/server";
import { getCoinMarkets, getRwaDetail, getRwaTickers } from "@/lib/coingecko/cached";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import type { AssetLiveSummary, AssetLiveView, AssetVenueView } from "./live-types";
import { summariseLiveView, type LastGood } from "./mapping-check";
import { createLiveService } from "./live-service";
import { createVenueService } from "./venue-service";
import type { VenueLastGood } from "./venues";

/**
 * Server-only entry point for live CoinGecko data. Client components must
 * never import this file; they receive AssetLiveView as props.
 *
 * Calls connection() so live data is resolved per request (inside a
 * Suspense boundary) rather than frozen into the build. The underlying
 * CoinGecko reads are cached (see lib/coingecko/cached.ts).
 */

const lastGood = new Map<string, LastGood>();

const getAssetLiveViewFor = createLiveService({
  getRwaDetail,
  getCoinMarkets,
  now: () => Date.now(),
  lastGood,
});

export async function getAssetLiveView(assetId: string): Promise<AssetLiveView> {
  await connection();
  const asset = UNDERLYING_ASSETS.find((a) => a.id === assetId);
  if (!asset) return { state: "not-integrated" };
  const products = TOKENISED_PRODUCTS.filter((p) => p.assetId === asset.id);
  return getAssetLiveViewFor(asset, products);
}

/** Live summaries for Discover cards, for every asset with live data enabled. */
export async function getLiveSummaries(): Promise<Record<string, AssetLiveSummary>> {
  await connection();
  const entries = await Promise.all(
    UNDERLYING_ASSETS.map(async (asset) => {
      const products = TOKENISED_PRODUCTS.filter((p) => p.assetId === asset.id);
      const view = await getAssetLiveViewFor(asset, products);
      return [asset.id, summariseLiveView(view, products.length)] as const;
    }),
  );
  return Object.fromEntries(entries);
}

const venueLastGood = new Map<string, VenueLastGood>();

const getAssetVenueViewFor = createVenueService({
  getRwaTickers,
  now: () => Date.now(),
  lastGood: venueLastGood,
});

/** Live view plus trading venues for one asset (used by Compare). */
export async function getAssetCompareData(
  assetId: string,
): Promise<{ live: AssetLiveView; venues: AssetVenueView }> {
  await connection();
  const asset = UNDERLYING_ASSETS.find((a) => a.id === assetId);
  if (!asset) return { live: { state: "not-integrated" }, venues: { state: "not-integrated" } };
  const products = TOKENISED_PRODUCTS.filter((p) => p.assetId === asset.id);
  const live = await getAssetLiveViewFor(asset, products);
  const venues = await getAssetVenueViewFor(asset, live);
  return { live, venues };
}
