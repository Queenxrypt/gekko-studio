import type { CoinGeckoFailure } from "./errors";

/**
 * Cache lifetimes for CoinGecko reads, in seconds (Next.js cacheLife profiles).
 * Pure, so the policy can be tested without Next.js.
 *
 * - Success: reused for 5 minutes, then refreshed in the background on the
 *   next request. Dropped after 10 minutes without requests. The page always
 *   shows when the data was fetched, so a cached result is never shown as
 *   newer than it is.
 * - Failure: cached briefly so an outage is not retried on every page view.
 *   A cached failure is still a failure: the page shows the last good result
 *   marked stale, or "unavailable", never a live check.
 * - Rate limit with Retry-After: the failure is cached for the full
 *   Retry-After (at least 15 s, no upper limit). The cache alone cannot
 *   guarantee the wait (entries can be evicted, and serverless instances do
 *   not share the in-memory cache), so the client also pauses all requests
 *   until Retry-After has passed (RateLimitPause in client.ts).
 */

export interface CacheLifeProfile {
  stale: number;
  revalidate: number;
  expire: number;
}

export const SUCCESS_LIFE: CacheLifeProfile = { stale: 300, revalidate: 300, expire: 600 };
export const FAILURE_LIFE: CacheLifeProfile = { stale: 30, revalidate: 15, expire: 60 };

export const MIN_RETRY_AFTER_SECONDS = 15;

export function failureLife(failure: CoinGeckoFailure): CacheLifeProfile {
  const retryAfter = failure.retryAfterSeconds;
  if (failure.kind !== "rate-limited" || retryAfter == null || !Number.isFinite(retryAfter)) return FAILURE_LIFE;
  const wait = Math.max(MIN_RETRY_AFTER_SECONDS, Math.ceil(retryAfter));
  return { stale: FAILURE_LIFE.stale, revalidate: wait, expire: wait + FAILURE_LIFE.expire };
}

/**
 * Parse a Retry-After header: delay-seconds or an HTTP date (RFC 9110 §10.2.3).
 * Returns whole seconds from now, or null when absent or unreadable.
 */
export function parseRetryAfter(header: string | null, nowMs: number = Date.now()): number | null {
  if (!header) return null;
  const value = header.trim();
  if (/^\d+$/.test(value)) return Number(value);
  if (!/^[A-Za-z]{3}, /.test(value)) return null; // HTTP dates start with the day name
  const at = Date.parse(value);
  if (Number.isNaN(at)) return null;
  return Math.max(0, Math.ceil((at - nowMs) / 1000));
}
