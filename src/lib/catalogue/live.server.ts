import "server-only";

import { connection } from "next/server";
import { getCoinMarkets, getRwaDetail, getRwaMarkets, getRwaTickers } from "@/lib/coingecko/cached";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import type { AssetLiveView, AssetPrice, AssetVenueView } from "./live-types";
import type { LastGood } from "./mapping-check";
import { createLiveService } from "./live-service";
import { createPriceService, type PriceMemory } from "./price-service";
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

const priceMemory: PriceMemory = { last: null };

const getPrices = createPriceService({ getRwaMarkets, now: () => Date.now(), memory: priceMemory });

/** Tokenised market price per asset ID, for Discover and the asset page. One request covers every asset. */
export async function getAssetPrices(): Promise<Record<string, AssetPrice>> {
  await connection();
  return getPrices(UNDERLYING_ASSETS);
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
