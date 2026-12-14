import "server-only";

import type { Fetched } from "@/lib/coingecko/errors";
import type { RwaMarket } from "@/lib/coingecko/validate";
import type { AssetPrice } from "./live-types";
import { LAST_GOOD_MAX_AGE_MS, PROVIDER_STALE_AFTER_MS } from "./mapping-check";
import type { UnderlyingAsset } from "./types";

/**
 * Tokenised market prices for Discover, with injected dependencies. An asset
 * without a usable price is simply absent from the result: the card then says
 * there is no price, and never shows a guessed one. If a refresh fails, the
 * last good prices are reused for a limited time and marked stale.
 */
export interface PriceMemory {
  last: { prices: Record<string, AssetPrice>; storedAtMs: number } | null;
}

export interface PriceDeps {
  getRwaMarkets: (rwaIds: readonly string[]) => Promise<Fetched<RwaMarket[]>>;
  now: () => number;
  memory: PriceMemory;
}

export function createPriceService(deps: PriceDeps) {
  return async function getPrices(assets: readonly UnderlyingAsset[]): Promise<Record<string, AssetPrice>> {
    const linked = assets.flatMap((a) => (a.coingecko ? [{ assetId: a.id, rwaId: a.coingecko.rwaId }] : []));
    const result = await deps.getRwaMarkets(linked.map((l) => l.rwaId).sort());
    if (!result.ok) {
      const { last } = deps.memory;
      if (!last || deps.now() - last.storedAtMs > LAST_GOOD_MAX_AGE_MS) return {};
      return Object.fromEntries(Object.entries(last.prices).map(([id, p]) => [id, { ...p, stale: true }]));
    }
    const rows = new Map(result.data.map((r) => [r.id, r]));
    const prices: Record<string, AssetPrice> = {};
    for (const { assetId, rwaId } of linked) {
      const row = rows.get(rwaId);
      if (!row || row.currentPrice === null || row.currentPrice <= 0) continue;
      const at = row.lastUpdated ?? result.fetchedAt;
      prices[assetId] = {
        priceUsd: row.currentPrice,
        change24hPct: row.priceChangePercentage24h,
        stale: row.lastUpdated === null || Date.parse(result.fetchedAt) - Date.parse(row.lastUpdated) > PROVIDER_STALE_AFTER_MS,
        at,
      };
    }
    deps.memory.last = { prices, storedAtMs: deps.now() };
    return prices;
  };
}
