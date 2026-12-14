import "server-only";

/**
 * Server-only access to secret environment variables.
 *
 * Importing this module from a Client Component fails the build (via the
 * `server-only` package), so secrets cannot be bundled for the browser.
 * Values are read lazily at call time, never at import time, and error
 * messages name the missing variable but never include any value.
 */

export class MissingServerEnvError extends Error {
  readonly variable: string;

  constructor(variable: string) {
    super(`Missing required server environment variable: ${variable}`);
    this.name = "MissingServerEnvError";
    this.variable = variable;
  }
}

type Env = Readonly<Record<string, string | undefined>>;

function readRequired(variable: string, env: Env): string {
  const raw = env[variable];
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value === "") {
    throw new MissingServerEnvError(variable);
  }
  return value;
}

/** CoinGecko Analyst API key, sent as `x-cg-pro-api-key` by server code only. */
export function getCoinGeckoApiKey(env: Env = process.env): string {
  return readRequired("COINGECKO_API_KEY", env);
}

/** Solana RPC endpoint (may embed a provider key). Server-side only, never logged. */
export function getSolanaRpcUrl(env: Env = process.env): string {
  const value = readRequired("SOLANA_RPC_URL", env);
  if (!/^https:\/\//.test(value)) throw new MissingServerEnvError("SOLANA_RPC_URL");
  return value;
}

/**
 * Jupiter API key, sent as `x-api-key`. Optional: Jupiter documents keyless
 * requests at a lower rate limit, so an empty value returns null.
 */
export function getJupiterApiKey(env: Env = process.env): string | null {
  const raw = env.JUPITER_API_KEY;
  const value = typeof raw === "string" ? raw.trim() : "";
  return value === "" ? null : value;
}

/**
 * Shared store for issued purchase orders (Redis over REST). Null when not
 * configured or not HTTPS: orders are then refused. URL and token must come
 * from the same pair of names.
 */
export function getOrderStoreConfig(env: Env = process.env): { url: string; token: string } | null {
  for (const [urlName, tokenName] of [
    ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
    ["KV_REST_API_URL", "KV_REST_API_TOKEN"],
  ]) {
    const url = env[urlName]?.trim() ?? "";
    const token = env[tokenName]?.trim() ?? "";
    if (/^https:\/\//.test(url) && token !== "") return { url, token };
  }
  return null;
}
