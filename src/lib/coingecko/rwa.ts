import "server-only";

import type { CoinGeckoClient } from "./client";
import { parseCoinMarkets, parseRwaDetail, type CoinMarket, type RwaDetail } from "./validate";

/**
 * Endpoint functions. Each throws CoinGeckoError on failure.
 *
 * GET /rwas/{id}?tokens=true
 *   The RWA (underlying asset) with every token that tracks it, including
 *   each token's platform addresses and issuer. Only `tokens` is requested:
 *   the RWA-level tokenized_market_data aggregates all tokens and is not used.
 *
 * GET /coins/markets?vs_currency=usd&ids=...
 *   Per-token market data. Each RWA token ID is also a coin ID (per the
 *   /rwas/{id} docs).
 */

/** RWA IDs are lowercase slugs, e.g. "apple" or "gold". */
const RWA_ID = /^[a-z0-9-]+$/;
const COIN_ID = /^[a-z0-9-]+$/;

export async function fetchRwaDetail(client: CoinGeckoClient, rwaId: string): Promise<RwaDetail> {
  if (!RWA_ID.test(rwaId)) throw new Error(`Invalid RWA id: ${rwaId}`);
  return client.get(`/rwas/${rwaId}`, { tokens: true }, parseRwaDetail);
}

export async function fetchCoinMarkets(
  client: CoinGeckoClient,
  coinIds: readonly string[],
): Promise<CoinMarket[]> {
  if (coinIds.length === 0) return [];
  for (const id of coinIds) if (!COIN_ID.test(id)) throw new Error(`Invalid coin id: ${id}`);
  return client.get(
    "/coins/markets",
    { vs_currency: "usd", ids: [...coinIds].sort(), precision: "full" },
    parseCoinMarkets,
  );
}
