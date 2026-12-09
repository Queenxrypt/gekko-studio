import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createCoinGeckoClient } from "./client";
import { CoinGeckoError } from "./errors";
import { fetchRwaTickers, TICKERS_MAX_PAGES, TICKERS_TIMEOUT_MS } from "./rwa";
import { RWA_APPLE_TICKERS_RESPONSE } from "./test-fixtures";
import { MalformedResponseError, parseRwaTickers } from "./validate";

const FAKE_KEY = "test-fixture-not-a-real-key";
const clone = <T,>(value: unknown): T => JSON.parse(JSON.stringify(value)) as T;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("parseRwaTickers", () => {
  it("maps the recorded response, keeping coin_id for attribution", () => {
    const page = parseRwaTickers(RWA_APPLE_TICKERS_RESPONSE);
    expect(page.name).toBe("Apple");
    expect(page.tickers).toHaveLength(RWA_APPLE_TICKERS_RESPONSE.tickers.length);
    expect(page.invalidTickerCount).toBe(0);
    const kraken = page.tickers.find((t) => t.coinId === "apple-xstock" && t.venueId === "kraken");
    expect(kraken).toMatchObject({ venueName: "Kraken", base: "AAPLX", target: "USD", isStale: false, isAnomaly: false });
    expect(kraken?.volumeUsd).toBeTypeOf("number");
    expect(kraken?.bidAskSpreadPercentage).toBeTypeOf("number");
  });

  it("keeps CoinGecko's stale and anomaly flags as returned", () => {
    const page = parseRwaTickers(RWA_APPLE_TICKERS_RESPONSE);
    expect(page.tickers.some((t) => t.isStale === true)).toBe(true);
    expect(page.tickers.some((t) => t.isAnomaly === true)).toBe(true);
  });

  it("turns missing spread and depth into null, never 0", () => {
    const body = clone<{ tickers: Record<string, unknown>[] }>(RWA_APPLE_TICKERS_RESPONSE);
    body.tickers[0].bid_ask_spread_percentage = null;
    delete body.tickers[0].cost_to_move_up_usd;
    body.tickers[0].converted_volume = {};
    const t = parseRwaTickers(body).tickers[0];
    expect(t.bidAskSpreadPercentage).toBeNull();
    expect(t.costToMoveUpUsd).toBeNull();
    expect(t.volumeUsd).toBeNull();
  });

  it("drops tickers without coin_id or venue, and counts them", () => {
    const body = clone<{ tickers: Record<string, unknown>[] }>(RWA_APPLE_TICKERS_RESPONSE);
    delete body.tickers[0].coin_id;
    body.tickers[1].market = null;
    body.tickers.push("garbage" as unknown as Record<string, unknown>);
    const page = parseRwaTickers(body);
    expect(page.invalidTickerCount).toBe(3);
    expect(page.tickers).toHaveLength(RWA_APPLE_TICKERS_RESPONSE.tickers.length - 2);
  });

  it("accepts only https trade links", () => {
    const body = clone<{ tickers: Record<string, unknown>[] }>(RWA_APPLE_TICKERS_RESPONSE);
    body.tickers[0].trade_url = "javascript:alert(1)";
    body.tickers[1].trade_url = "https://example.com/trade";
    const page = parseRwaTickers(body);
    expect(page.tickers[0].tradeUrl).toBeNull();
    expect(page.tickers[1].tradeUrl).toBe("https://example.com/trade");
  });

  it("rejects responses without a tickers array", () => {
    expect(() => parseRwaTickers({ name: "Apple" })).toThrow(MalformedResponseError);
    expect(() => parseRwaTickers([])).toThrow(MalformedResponseError);
  });
});

describe("fetchRwaTickers", () => {
  const ticker = RWA_APPLE_TICKERS_RESPONSE.tickers[0];
  const pageOf = (n: number) => ({ name: "Apple", tickers: Array.from({ length: n }, () => ticker) });

  it("requests depth, symbol pairs and volume order, and stops at a short page", async () => {
    const fetchImpl = vi.fn(async () => json(pageOf(3)));
    const client = createCoinGeckoClient({ getApiKey: () => FAKE_KEY, fetchImpl });
    const result = await fetchRwaTickers(client, "apple");
    expect(result).toMatchObject({ truncated: false, invalidTickerCount: 0 });
    expect(result.tickers).toHaveLength(3);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const url = new URL((fetchImpl.mock.calls[0] as unknown as [string])[0]);
    expect(url.pathname).toBe("/api/v3/rwas/apple/tickers");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      depth: "true",
      dex_pair_format: "symbol",
      order: "volume_desc",
      page: "1",
    });
  });

  it("reads further pages while they are full, and stops at an empty page", async () => {
    const pages = [pageOf(100), pageOf(0)];
    const fetchImpl = vi.fn(async () => json(pages.shift()));
    const client = createCoinGeckoClient({ getApiKey: () => FAKE_KEY, fetchImpl });
    const result = await fetchRwaTickers(client, "apple");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ truncated: false });
    expect(result.tickers).toHaveLength(100);
  });

  it("stops at the page cap and reports truncation", async () => {
    const fetchImpl = vi.fn(async () => json(pageOf(100)));
    const client = createCoinGeckoClient({ getApiKey: () => FAKE_KEY, fetchImpl });
    const result = await fetchRwaTickers(client, "apple");
    expect(fetchImpl).toHaveBeenCalledTimes(TICKERS_MAX_PAGES);
    expect(result.truncated).toBe(true);
  });

  it("fails the whole read when any page fails (no partial venue lists)", async () => {
    const responses = [json(pageOf(100)), json({ status: { error_code: 429 } }, 429)];
    const fetchImpl = vi.fn(async () => responses.shift()!);
    const client = createCoinGeckoClient({ getApiKey: () => FAKE_KEY, fetchImpl });
    await expect(fetchRwaTickers(client, "apple")).rejects.toMatchObject({ kind: "rate-limited" });
  });

  it("rejects an RWA id that could alter the path", async () => {
    const fetchImpl = vi.fn();
    const client = createCoinGeckoClient({ getApiKey: () => FAKE_KEY, fetchImpl });
    await expect(fetchRwaTickers(client, "../coins")).rejects.toThrow(/Invalid RWA id/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("uses the longer tickers timeout, overriding the client default", async () => {
    const spy = vi.spyOn(AbortSignal, "timeout");
    try {
      const fetchImpl = vi.fn(async () => json(pageOf(1)));
      const client = createCoinGeckoClient({ getApiKey: () => FAKE_KEY, fetchImpl, timeoutMs: 1_000 });
      await fetchRwaTickers(client, "apple");
      expect(spy).toHaveBeenLastCalledWith(TICKERS_TIMEOUT_MS);
      await client.get("/rwas/apple", {}, () => null);
      expect(spy).toHaveBeenLastCalledWith(1_000); // other requests keep the client default
    } finally {
      spy.mockRestore();
    }
  });

  it("maps a timeout on the tickers request to a timeout error", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    const client = createCoinGeckoClient({ getApiKey: () => FAKE_KEY, fetchImpl });
    const error = await fetchRwaTickers(client, "apple").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CoinGeckoError);
    expect((error as CoinGeckoError).kind).toBe("timeout");
    expect((error as CoinGeckoError).message).toContain(`${TICKERS_TIMEOUT_MS} ms`);
  });
});
