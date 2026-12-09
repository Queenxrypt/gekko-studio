import "server-only";

import { cacheLife } from "next/cache";
import { createCoinGeckoClient } from "./client";
import { toFailure, type Fetched } from "./errors";
import { fetchCoinMarkets, fetchRwaDetail, fetchRwaTickers, type RwaTickers } from "./rwa";
import type { CoinMarket, RwaDetail } from "./validate";

/**
 * Cached CoinGecko reads ("use cache", Next.js Cache Components).
 *
 * Freshness policy:
 * - Success: reused for 60 s, then refreshed in the background on the next
 *   request (revalidate 60 s). Dropped after 10 minutes without requests.
 *   CoinGecko itself serves these endpoints with max-age 30 s.
 * - Failure: cached briefly (refresh after 15 s, dropped after 60 s) so an
 *   outage or rate limit is not hammered on every page view.
 *
 * Cached functions return a serializable result instead of throwing: thrown
 * errors lose their type when they cross the cache boundary. The API key is
 * read inside the client at request time and is never part of a cache key
 * or a cached value.
 */

const SUCCESS_LIFE = { stale: 60, revalidate: 60, expire: 600 };
const FAILURE_LIFE = { stale: 30, revalidate: 15, expire: 60 };

export async function getRwaDetail(rwaId: string): Promise<Fetched<RwaDetail>> {
  "use cache";
  try {
    const data = await fetchRwaDetail(createCoinGeckoClient(), rwaId);
    cacheLife(SUCCESS_LIFE);
    return { ok: true, data, fetchedAt: new Date().toISOString() };
  } catch (error) {
    cacheLife(FAILURE_LIFE);
    const failure = toFailure(error);
    console.warn(`[coingecko] /rwas/${rwaId} failed: ${failure.kind} ${failure.status ?? ""}`);
    return { ok: false, failure, failedAt: new Date().toISOString() };
  }
}

/** Pass ids sorted so equal sets share one cache entry. */
export async function getCoinMarkets(coinIds: readonly string[]): Promise<Fetched<CoinMarket[]>> {
  "use cache";
  try {
    const data = await fetchCoinMarkets(createCoinGeckoClient(), coinIds);
    cacheLife(SUCCESS_LIFE);
    return { ok: true, data, fetchedAt: new Date().toISOString() };
  } catch (error) {
    cacheLife(FAILURE_LIFE);
    const failure = toFailure(error);
    console.warn(`[coingecko] /coins/markets failed: ${failure.kind} ${failure.status ?? ""}`);
    return { ok: false, failure, failedAt: new Date().toISOString() };
  }
}

export async function getRwaTickers(rwaId: string): Promise<Fetched<RwaTickers>> {
  "use cache";
  try {
    const data = await fetchRwaTickers(createCoinGeckoClient(), rwaId);
    cacheLife(SUCCESS_LIFE);
    return { ok: true, data, fetchedAt: new Date().toISOString() };
  } catch (error) {
    cacheLife(FAILURE_LIFE);
    const failure = toFailure(error);
    console.warn(`[coingecko] /rwas/${rwaId}/tickers failed: ${failure.kind} ${failure.status ?? ""}`);
    return { ok: false, failure, failedAt: new Date().toISOString() };
  }
}
