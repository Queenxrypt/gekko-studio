import "server-only";

import { getCoinGeckoApiKey, MissingServerEnvError } from "@/lib/env/server";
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
}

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

function parseRetryAfter(header: string | null): number | null {
  if (!header) return null;
  const seconds = Number(header);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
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
        throw errorForStatus(
          response.status,
          readErrorCode(body),
          parseRetryAfter(response.headers.get("retry-after")),
          path,
        );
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
