import "server-only";

import { cacheLife } from "next/cache";
import { createCoinGeckoClient } from "./client";
import { failureLife, SUCCESS_LIFE } from "./cache-policy";
import { toFailure, type Fetched } from "./errors";
import { fetchSolanaMarket } from "./onchain";
import { fetchCoinMarkets, fetchRwaDetail, fetchRwaMarkets, fetchRwaTickers, type RwaTickers } from "./rwa";
import type { SolanaMarket } from "@/lib/trade/solana-market";
import type { CoinMarket, RwaDetail, RwaMarket } from "./validate";

/**
 * Cached CoinGecko reads ("use cache", Next.js Cache Components). Lifetimes,
 * including Retry-After handling for rate limits, are in cache-policy.ts.
 *
 * Cached functions return a serializable result instead of throwing: thrown
 * errors lose their type when they cross the cache boundary. The API key is
 * read inside the client at request time and is never part of a cache key
 * or a cached value.
 */

export async function getRwaDetail(rwaId: string): Promise<Fetched<RwaDetail>> {
  "use cache";
  try {
    const data = await fetchRwaDetail(createCoinGeckoClient(), rwaId);
    cacheLife(SUCCESS_LIFE);
    return { ok: true, data, fetchedAt: new Date().toISOString() };
  } catch (error) {
    const failure = toFailure(error);
    cacheLife(failureLife(failure));
    console.warn(`[coingecko] /rwas/${rwaId} failed: ${failure.kind} ${failure.status ?? ""}${failure.retryAfterSeconds != null ? ` retry-after ${failure.retryAfterSeconds}s` : ""}`);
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
    const failure = toFailure(error);
    cacheLife(failureLife(failure));
    console.warn(`[coingecko] /coins/markets failed: ${failure.kind} ${failure.status ?? ""}${failure.retryAfterSeconds != null ? ` retry-after ${failure.retryAfterSeconds}s` : ""}`);
    return { ok: false, failure, failedAt: new Date().toISOString() };
  }
}

/** Tokenised market price per asset, for Discover. Pass ids sorted so equal sets share one cache entry. */
export async function getRwaMarkets(rwaIds: readonly string[]): Promise<Fetched<RwaMarket[]>> {
  "use cache";
  try {
    const data = await fetchRwaMarkets(createCoinGeckoClient(), rwaIds);
    cacheLife(SUCCESS_LIFE);
    return { ok: true, data, fetchedAt: new Date().toISOString() };
  } catch (error) {
    const failure = toFailure(error);
    cacheLife(failureLife(failure));
    console.warn(`[coingecko] /rwas/markets failed: ${failure.kind} ${failure.status ?? ""}${failure.retryAfterSeconds != null ? ` retry-after ${failure.retryAfterSeconds}s` : ""}`);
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
    const failure = toFailure(error);
    cacheLife(failureLife(failure));
    console.warn(`[coingecko] /rwas/${rwaId}/tickers failed: ${failure.kind} ${failure.status ?? ""}${failure.retryAfterSeconds != null ? ` retry-after ${failure.retryAfterSeconds}s` : ""}`);
    return { ok: false, failure, failedAt: new Date().toISOString() };
  }
}

/** Solana pools for one mint. No stale fallback: a purchase check needs current data or none. */
export async function getSolanaMarket(mint: string): Promise<Fetched<SolanaMarket>> {
  "use cache";
  try {
    const data = await fetchSolanaMarket(createCoinGeckoClient(), mint);
    cacheLife(SUCCESS_LIFE);
    return { ok: true, data, fetchedAt: new Date().toISOString() };
  } catch (error) {
    const failure = toFailure(error);
    cacheLife(failureLife(failure));
    console.warn(`[coingecko] /onchain pools failed: ${failure.kind} ${failure.status ?? ""}${failure.retryAfterSeconds != null ? ` retry-after ${failure.retryAfterSeconds}s` : ""}`);
    return { ok: false, failure, failedAt: new Date().toISOString() };
  }
}
