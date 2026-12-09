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
