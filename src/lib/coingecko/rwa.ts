import "server-only";

import type { CoinGeckoClient } from "./client";
import {
  parseCoinMarkets,
  parseRwaDetail,
  parseRwaMarkets,
  parseRwaTickers,
  type CoinMarket,
  type RwaDetail,
  type RwaMarket,
  type RwaTicker,
} from "./validate";

/**
 * Endpoint functions. Each throws CoinGeckoError on failure.
 *
 * GET /rwas/{id}?tokens=true
 *   The RWA (underlying asset) with every token that tracks it, including
 *   each token's platform addresses and issuer. Only `tokens` is requested.
 *
 * GET /rwas/markets?vs_currency=usd&ids=...
 *   One combined "tokenised market" price per asset, for the Discover cards.
 *   CoinGecko documents it as the aggregated tokenised market, not the
 *   underlying asset's spot price, so it is always labelled that way.
 *
 * GET /coins/markets?vs_currency=usd&ids=...
 *   Per-token market data. Each RWA token ID is also a coin ID (per the
 *   /rwas/{id} docs).
 *
 * GET /rwas/{id}/tickers?depth=true&dex_pair_format=symbol&page=N
 *   Every market for every token tracking the RWA, 100 per page. Each ticker
 *   names its token in `coin_id`. depth=true adds the 2% order book depth.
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

export async function fetchRwaMarkets(client: CoinGeckoClient, rwaIds: readonly string[]): Promise<RwaMarket[]> {
  if (rwaIds.length === 0) return [];
  for (const id of rwaIds) if (!RWA_ID.test(id)) throw new Error(`Invalid RWA id: ${id}`);
  return client.get("/rwas/markets", { vs_currency: "usd", ids: [...rwaIds].sort() }, parseRwaMarkets);
}

/** 100 tickers per page (documented). More pages than this are not read. */
export const TICKERS_PAGE_SIZE = 100;
export const TICKERS_MAX_PAGES = 5;
/** First uncached responses took 4.5–7.9 s on 2026-12-09, close to the default timeout. */
export const TICKERS_TIMEOUT_MS = 15_000;

export interface RwaTickers {
  tickers: RwaTicker[];
  invalidTickerCount: number;
  /** True if TICKERS_MAX_PAGES full pages were read and more may exist. */
  truncated: boolean;
}

export async function fetchRwaTickers(client: CoinGeckoClient, rwaId: string): Promise<RwaTickers> {
  if (!RWA_ID.test(rwaId)) throw new Error(`Invalid RWA id: ${rwaId}`);
  const tickers: RwaTicker[] = [];
  let invalidTickerCount = 0;
  for (let page = 1; page <= TICKERS_MAX_PAGES; page += 1) {
    const result = await client.get(
      `/rwas/${rwaId}/tickers`,
      { depth: true, dex_pair_format: "symbol", order: "volume_desc", page },
      parseRwaTickers,
      { timeoutMs: TICKERS_TIMEOUT_MS },
    );
    tickers.push(...result.tickers);
    invalidTickerCount += result.invalidTickerCount;
    const received = result.tickers.length + result.invalidTickerCount;
    if (received < TICKERS_PAGE_SIZE) return { tickers, invalidTickerCount, truncated: false };
  }
  return { tickers, invalidTickerCount, truncated: true };
}
