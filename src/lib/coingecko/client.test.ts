import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { MissingServerEnvError } from "@/lib/env/server";
import { COINGECKO_BASE_URL, createCoinGeckoClient, createRateLimitPause } from "./client";
import { CoinGeckoError } from "./errors";
import { fetchCoinMarkets, fetchRwaDetail } from "./rwa";
import { COIN_MARKETS_APPLE_RESPONSE, RWA_APPLE_RESPONSE } from "./test-fixtures";
import { parseRwaDetail } from "./validate";

const FAKE_KEY = "test-fixture-not-a-real-key";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function clientWith(respond: () => Response | Promise<Response>) {
  const fetchImpl = vi.fn(async () => respond());
  const client = createCoinGeckoClient({ rateLimitPause: createRateLimitPause(), getApiKey: () => FAKE_KEY, fetchImpl });
  return { client, fetchImpl };
}

async function captureError(promise: Promise<unknown>): Promise<CoinGeckoError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(CoinGeckoError);
    return error as CoinGeckoError;
  }
  throw new Error("expected the request to fail");
}

describe("CoinGecko client: successful requests", () => {
  it("calls the Analyst base URL with the key in the x-cg-pro-api-key header only", async () => {
    const { client, fetchImpl } = clientWith(() => jsonResponse(RWA_APPLE_RESPONSE));
    const rwa = await fetchRwaDetail(client, "apple");

    expect(rwa.id).toBe("apple");
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${COINGECKO_BASE_URL}/rwas/apple?tokens=true`);
    expect(url).toMatch(/^https:\/\/pro-api\.coingecko\.com\/api\/v3\//);
    expect(url).not.toContain(FAKE_KEY);
    expect((init.headers as Record<string, string>)["x-cg-pro-api-key"]).toBe(FAKE_KEY);
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("requests per-token markets in USD with sorted ids", async () => {
    const { client, fetchImpl } = clientWith(() => jsonResponse(COIN_MARKETS_APPLE_RESPONSE));
    const markets = await fetchCoinMarkets(client, ["apple-xstock", "apple-backpack-securities"]);
    expect(markets).toHaveLength(4);
    const url = new URL((fetchImpl.mock.calls[0] as unknown as [string])[0]);
    expect(url.pathname).toBe("/api/v3/coins/markets");
    expect(url.searchParams.get("vs_currency")).toBe("usd");
    expect(url.searchParams.get("ids")).toBe("apple-backpack-securities,apple-xstock");
  });

  it("skips the request entirely for an empty id list", async () => {
    const { client, fetchImpl } = clientWith(() => jsonResponse([]));
    expect(await fetchCoinMarkets(client, [])).toEqual([]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects ids that could alter the request path", async () => {
    const { client, fetchImpl } = clientWith(() => jsonResponse({}));
    await expect(fetchRwaDetail(client, "../coins/list")).rejects.toThrow(/Invalid RWA id/);
    await expect(fetchCoinMarkets(client, ["a&x=1"])).rejects.toThrow(/Invalid coin id/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("CoinGecko client: failures", () => {
  it("maps 401 to an auth error with CoinGecko's error code", async () => {
    const { client } = clientWith(() =>
      jsonResponse({ status: { error_code: 10002, error_message: "API Key Missing" } }, 401),
    );
    const error = await captureError(fetchRwaDetail(client, "apple"));
    expect(error.kind).toBe("auth");
    expect(error.status).toBe(401);
    expect(error.errorCode).toBe(10002);
  });

  it("maps 403 and plan restriction (10005) to forbidden", async () => {
    const a = await captureError(fetchRwaDetail(clientWith(() => jsonResponse({}, 403)).client, "apple"));
    expect(a.kind).toBe("forbidden");
    const b = await captureError(
      fetchRwaDetail(clientWith(() => jsonResponse({ status: { error_code: 10005 } }, 400)).client, "apple"),
    );
    expect(b.kind).toBe("forbidden");
  });

  it("maps 429 to rate-limited and reads Retry-After", async () => {
    const { client } = clientWith(() => jsonResponse({}, 429, { "retry-after": "12" }));
    const error = await captureError(fetchRwaDetail(client, "apple"));
    expect(error.kind).toBe("rate-limited");
    expect(error.retryAfterSeconds).toBe(12);
  });

  it.each([500, 502, 503])("maps %i to a server error", async (status) => {
    const { client } = clientWith(() => new Response("<html>oops</html>", { status }));
    expect((await captureError(fetchRwaDetail(client, "apple"))).kind).toBe("server");
  });

  it("maps 400 and 404 to bad-request", async () => {
    for (const status of [400, 404]) {
      const { client } = clientWith(() => jsonResponse({ error: "Incorrect path" }, status));
      expect((await captureError(fetchRwaDetail(client, "apple"))).kind).toBe("bad-request");
    }
  });

  it("treats a 200 with a non-JSON body as malformed", async () => {
    const { client } = clientWith(() => new Response("not json", { status: 200 }));
    expect((await captureError(fetchRwaDetail(client, "apple"))).kind).toBe("malformed");
  });

  it("treats a 200 that fails validation as malformed", async () => {
    const { client } = clientWith(() => jsonResponse({ id: "apple" })); // no tokens
    const error = await captureError(fetchRwaDetail(client, "apple"));
    expect(error.kind).toBe("malformed");
    expect(error.message).toMatch(/tokens/);
  });

  it("maps an aborted request to timeout", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    const client = createCoinGeckoClient({ rateLimitPause: createRateLimitPause(), getApiKey: () => FAKE_KEY, fetchImpl, timeoutMs: 5 });
    const error = await captureError(fetchRwaDetail(client, "apple"));
    expect(error.kind).toBe("timeout");
  });

  it("maps a connection failure to network", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const client = createCoinGeckoClient({ rateLimitPause: createRateLimitPause(), getApiKey: () => FAKE_KEY, fetchImpl });
    expect((await captureError(fetchRwaDetail(client, "apple"))).kind).toBe("network");
  });

  it("fails with missing-key before any network call when the key is not configured", async () => {
    const fetchImpl = vi.fn();
    const client = createCoinGeckoClient({
      rateLimitPause: createRateLimitPause(),
      getApiKey: () => {
        throw new MissingServerEnvError("COINGECKO_API_KEY");
      },
      fetchImpl,
    });
    expect((await captureError(fetchRwaDetail(client, "apple"))).kind).toBe("missing-key");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("API key secrecy", () => {
  it("never includes the key in error messages, even if the provider echoes it", async () => {
    const echo = { status: { error_code: 10010, error_message: `bad key ${FAKE_KEY}` } };
    for (const status of [400, 401, 403, 429, 500]) {
      const { client } = clientWith(() => jsonResponse(echo, status));
      const error = await captureError(fetchRwaDetail(client, "apple"));
      expect(error.message).not.toContain(FAKE_KEY);
      expect(JSON.stringify(error)).not.toContain(FAKE_KEY);
    }
    const { client } = clientWith(() => new Response(`not json ${FAKE_KEY}`, { status: 200 }));
    expect((await captureError(fetchRwaDetail(client, "apple"))).message).not.toContain(FAKE_KEY);
  });

  it.each(["client.ts", "rwa.ts", "cached.ts"])(
    "%s starts with import \"server-only\" so it cannot reach the browser",
    (file) => {
      const source = readFileSync(fileURLToPath(new URL(`./${file}`, import.meta.url)), "utf8");
      const firstStatement = source.split("\n").find((line) => line.trim() !== "");
      expect(firstStatement).toBe('import "server-only";');
    },
  );
});

describe("recorded fixture sanity", () => {
  it("parses the recorded /rwas/apple response", () => {
    const rwa = parseRwaDetail(RWA_APPLE_RESPONSE);
    expect(rwa.assetType).toBe("stock");
    expect(rwa.tokens.filter((t) => t.platforms.solana)).toHaveLength(4);
  });
});

describe("CoinGecko client: Retry-After pause", () => {
  const T0 = Date.parse("2026-12-13T12:00:00Z");
  function pausedClient(responses: Response[]) {
    let t = T0;
    const fetchImpl = vi.fn(async () => responses.shift() ?? jsonResponse(RWA_APPLE_RESPONSE));
    const client = createCoinGeckoClient({ getApiKey: () => FAKE_KEY, fetchImpl, rateLimitPause: createRateLimitPause(), now: () => t });
    return { client, fetchImpl, setTime: (ms: number) => (t = ms) };
  }

  it("sends no request before a Retry-After of more than 10 minutes has fully passed", async () => {
    const { client, fetchImpl, setTime } = pausedClient([jsonResponse({}, 429, { "retry-after": "3600" })]);
    expect((await captureError(fetchRwaDetail(client, "apple"))).retryAfterSeconds).toBe(3600);
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    for (const elapsed of [1, 600, 601, 3599, 3599.999]) {
      setTime(T0 + elapsed * 1000);
      const error = await captureError(fetchRwaDetail(client, "apple"));
      expect(error.kind, String(elapsed)).toBe("rate-limited");
      expect(error.status).toBeNull(); // failed locally, not by CoinGecko
    }
    expect(fetchImpl).toHaveBeenCalledTimes(1); // nothing sent during the wait

    setTime(T0 + 3600 * 1000);
    await fetchRwaDetail(client, "apple");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("pauses every endpoint, not just the one that was rate-limited", async () => {
    const { client, fetchImpl, setTime } = pausedClient([jsonResponse({}, 429, { "retry-after": "900" })]);
    await captureError(fetchRwaDetail(client, "apple"));
    setTime(T0 + 899_000);
    await captureError(fetchCoinMarkets(client, ["apple-xstock"]));
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("honours an HTTP-date Retry-After until that exact time", async () => {
    const { client, fetchImpl, setTime } = pausedClient([jsonResponse({}, 429, { "retry-after": "Sun, 13 Dec 2026 14:00:00 GMT" })]);
    expect((await captureError(fetchRwaDetail(client, "apple"))).retryAfterSeconds).toBe(7200);
    setTime(Date.parse("2026-12-13T13:59:59Z"));
    expect((await captureError(fetchRwaDetail(client, "apple"))).retryAfterSeconds).toBe(1);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    setTime(Date.parse("2026-12-13T14:00:00Z"));
    await fetchRwaDetail(client, "apple");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("never shortens an existing pause when a later 429 asks for less", () => {
    const pause = createRateLimitPause();
    pause.extendTo(T0 + 3_600_000);
    pause.extendTo(T0 + 60_000);
    expect(pause.until()).toBe(T0 + 3_600_000);
  });

  it("does not pause on a 429 without Retry-After, or on other errors", async () => {
    const { client, fetchImpl } = pausedClient([jsonResponse({}, 429), new Response("x", { status: 503, headers: { "retry-after": "3600" } })]);
    await captureError(fetchRwaDetail(client, "apple"));
    await captureError(fetchRwaDetail(client, "apple"));
    await fetchRwaDetail(client, "apple");
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });
});
