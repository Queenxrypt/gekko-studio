/**
 * CoinGecko client errors. Messages are built from fixed text, HTTP status
 * and CoinGecko's numeric error code only, so they can never contain the API
 * key. Error codes are documented at
 * https://docs.coingecko.com/docs/errors-and-rate-limits
 */

export type CoinGeckoErrorKind =
  | "missing-key" // COINGECKO_API_KEY not configured on the server
  | "auth" // 401: missing or invalid key (10002, 10010, 10011)
  | "forbidden" // 403 or 10005 plan restriction
  | "rate-limited" // 429
  | "bad-request" // 400 / 10014 or 404 wrong path
  | "server" // 5xx
  | "timeout" // request exceeded the client timeout
  | "network" // DNS, connection reset, etc.
  | "malformed"; // 200 but body failed JSON parsing or validation

export class CoinGeckoError extends Error {
  readonly kind: CoinGeckoErrorKind;
  readonly status: number | null;
  readonly errorCode: number | null;
  readonly retryAfterSeconds: number | null;

  constructor(
    kind: CoinGeckoErrorKind,
    message: string,
    options: {
      status?: number | null;
      errorCode?: number | null;
      retryAfterSeconds?: number | null;
    } = {},
  ) {
    super(message);
    this.name = "CoinGeckoError";
    this.kind = kind;
    this.status = options.status ?? null;
    this.errorCode = options.errorCode ?? null;
    this.retryAfterSeconds = options.retryAfterSeconds ?? null;
  }
}

/** Serializable form, safe to cache and to pass across server boundaries. */
export interface CoinGeckoFailure {
  kind: CoinGeckoErrorKind;
  status: number | null;
  errorCode: number | null;
  /** Seconds CoinGecko asked clients to wait (Retry-After), when it sent one. */
  retryAfterSeconds?: number | null;
}

export function toFailure(error: unknown): CoinGeckoFailure {
  if (error instanceof CoinGeckoError) {
    return { kind: error.kind, status: error.status, errorCode: error.errorCode, retryAfterSeconds: error.retryAfterSeconds };
  }
  return { kind: "network", status: null, errorCode: null };
}

/** Result of a cached CoinGecko read: data or a serializable failure. */
export type Fetched<T> =
  | { ok: true; data: T; fetchedAt: string }
  | { ok: false; failure: CoinGeckoFailure; failedAt: string };
