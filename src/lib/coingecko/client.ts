import "server-only";

import { getCoinGeckoApiKey, MissingServerEnvError } from "@/lib/env/server";
import { parseRetryAfter } from "./cache-policy";
import { CoinGeckoError } from "./errors";
import { MalformedResponseError } from "./validate";

/**
 * Server-only CoinGecko Analyst API client.
 * - Base URL https://pro-api.coingecko.com/api/v3, key in the
 *   x-cg-pro-api-key header (never in the URL, logs or error messages).
 * - Every request has a timeout.
 * - Non-2xx responses and invalid bodies become typed CoinGeckoErrors.
 */

export const COINGECKO_BASE_URL = "https://pro-api.coingecko.com/api/v3";
export const DEFAULT_TIMEOUT_MS = 10_000;

export type Query = Record<string, string | number | boolean | readonly string[]>;

export interface CoinGeckoClientOptions {
  /** Defaults to reading COINGECKO_API_KEY at request time. */
  getApiKey?: () => string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  /** Defaults to the pause shared by every client in this server process. */
  rateLimitPause?: RateLimitPause;
  /** Clock in ms; injectable for tests. */
  now?: () => number;
}

/**
 * Pause after a 429 with Retry-After. While it is active the client sends no
 * request at all and fails at once with "rate-limited", so no request leaves
 * this server process before CoinGecko's full Retry-After has passed. This
 * does not depend on the cache: cached entries can be evicted or not shared,
 * so the cache alone cannot guarantee the wait. CoinGecko's limit is per key,
 * so the pause covers every endpoint. It lasts the full requested time: there
 * is no upper limit. Scope: one server process (see README, CoinGecko).
 */
export interface RateLimitPause {
  /** Epoch ms before which no request may be sent, or null. */
  until(): number | null;
  /** Extend the pause to untilMs; never shortens an existing pause. */
  extendTo(untilMs: number): void;
}

export function createRateLimitPause(): RateLimitPause {
  let until: number | null = null;
  return {
    until: () => until,
    extendTo(untilMs) {
      if (until === null || untilMs > until) until = untilMs;
    },
  };
}

const PROCESS_RATE_LIMIT_PAUSE = createRateLimitPause();

export interface RequestOptions {
  /** Overrides the client timeout for one slow endpoint. */
  timeoutMs?: number;
}

export interface CoinGeckoClient {
  get<T>(path: string, query: Query, parse: (json: unknown) => T, options?: RequestOptions): Promise<T>;
}

function buildUrl(path: string, query: Query): string {
  const url = new URL(`${COINGECKO_BASE_URL}${path}`);
  for (const [name, value] of Object.entries(query)) {
    url.searchParams.set(name, Array.isArray(value) ? value.join(",") : String(value));
  }
  return url.toString();
}

function readErrorCode(body: unknown): number | null {
  if (typeof body !== "object" || body === null) return null;
  const status = (body as { status?: unknown }).status;
  if (typeof status !== "object" || status === null) return null;
  const code = (status as { error_code?: unknown }).error_code;
  return typeof code === "number" ? code : null;
}

function errorForStatus(
  status: number,
  errorCode: number | null,
  retryAfterSeconds: number | null,
  path: string,
): CoinGeckoError {
  const opts = { status, errorCode, retryAfterSeconds };
  const where = `CoinGecko ${path} responded ${status}${errorCode ? ` (error code ${errorCode})` : ""}`;
  if (status === 401) return new CoinGeckoError("auth", `${where}: authentication failed`, opts);
  if (status === 403 || errorCode === 10005)
    return new CoinGeckoError("forbidden", `${where}: access forbidden for this plan`, opts);
  if (status === 429) return new CoinGeckoError("rate-limited", `${where}: rate limit exceeded`, opts);
  if (status >= 500) return new CoinGeckoError("server", `${where}: server error`, opts);
  return new CoinGeckoError("bad-request", `${where}: request rejected`, opts);
}

export function createCoinGeckoClient(
  options: CoinGeckoClientOptions = {},
): CoinGeckoClient {
  const getApiKey = options.getApiKey ?? (() => getCoinGeckoApiKey());
  const fetchImpl = options.fetchImpl ?? fetch;
  const clientTimeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const pause = options.rateLimitPause ?? PROCESS_RATE_LIMIT_PAUSE;
  const now = options.now ?? Date.now;

  return {
    async get<T>(
      path: string,
      query: Query,
      parse: (json: unknown) => T,
      requestOptions: RequestOptions = {},
    ): Promise<T> {
      const timeoutMs = requestOptions.timeoutMs ?? clientTimeoutMs;
      let apiKey: string;
      try {
        apiKey = getApiKey();
      } catch (error) {
        if (error instanceof MissingServerEnvError) {
          throw new CoinGeckoError("missing-key", "CoinGecko API key is not configured on the server");
        }
        throw error;
      }

      const startedAt = now();
      const pausedUntil = pause.until();
      if (pausedUntil !== null && startedAt < pausedUntil) {
        const remaining = Math.ceil((pausedUntil - startedAt) / 1000);
        throw new CoinGeckoError("rate-limited", `CoinGecko ${path} not requested: waiting for Retry-After (${remaining} s left)`, {
          retryAfterSeconds: remaining,
        });
      }

      let response: Response;
      try {
        response = await fetchImpl(buildUrl(path, query), {
          headers: { accept: "application/json", "x-cg-pro-api-key": apiKey },
          signal: AbortSignal.timeout(timeoutMs),
          cache: "no-store", // caching is handled by the "use cache" layer
        });
      } catch (error) {
        const name = error instanceof Error ? error.name : "";
        if (name === "TimeoutError" || name === "AbortError") {
          throw new CoinGeckoError("timeout", `CoinGecko ${path} timed out after ${timeoutMs} ms`);
        }
        throw new CoinGeckoError("network", `CoinGecko ${path} request failed before a response`);
      }

      let body: unknown = null;
      let bodyReadFailed = false;
      try {
        body = await response.json();
      } catch {
        bodyReadFailed = true;
      }

      if (!response.ok) {
        const retryAfterSeconds = parseRetryAfter(response.headers.get("retry-after"), now());
        if (response.status === 429 && retryAfterSeconds !== null) pause.extendTo(now() + retryAfterSeconds * 1000);
        throw errorForStatus(response.status, readErrorCode(body), retryAfterSeconds, path);
      }
      if (bodyReadFailed) {
        throw new CoinGeckoError("malformed", `CoinGecko ${path} returned a body that is not valid JSON`, {
          status: response.status,
        });
      }
      try {
        return parse(body);
      } catch (error) {
        if (error instanceof MalformedResponseError) {
          throw new CoinGeckoError("malformed", `CoinGecko ${path}: ${error.message}`, {
            status: response.status,
          });
        }
        throw error;
      }
    },
  };
}
