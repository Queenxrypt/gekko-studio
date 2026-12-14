import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { Fetched } from "@/lib/coingecko/errors";
import { MalformedResponseError, parseRwaMarkets, type RwaMarket } from "@/lib/coingecko/validate";
import { UNDERLYING_ASSETS } from "./catalogue";
import { createPriceService, type PriceMemory } from "./price-service";

const T0 = Date.parse("2026-12-14T16:10:00Z");
/** Shape read from GET /rwas/markets on 14 December 2026, shortened. */
const row = (id: string, over: object = {}) => ({
  id,
  symbol: "x",
  name: "X",
  tokenized_market_data: { current_price: 129.2, price_change_percentage_24h: 0.84, last_updated: "2026-12-14T16:07:50Z", ...over },
});
const ok = (data: RwaMarket[]): Fetched<RwaMarket[]> => ({ ok: true, data, fetchedAt: new Date(T0).toISOString() });
const failed: Fetched<RwaMarket[]> = { ok: false, failure: { kind: "rate-limited", status: 429, errorCode: null }, failedAt: new Date(T0).toISOString() };

function setup(first: Fetched<RwaMarket[]>) {
  let now = T0;
  const memory: PriceMemory = { last: null };
  const getRwaMarkets = vi.fn(async () => first);
  return { getRwaMarkets, get: createPriceService({ getRwaMarkets, now: () => now, memory }), advance: (ms: number) => (now += ms) };
}

describe("tokenised market prices", () => {
  it("asks once for every asset and returns price and 24h change", async () => {
    const t = setup(ok(parseRwaMarkets(UNDERLYING_ASSETS.map((a) => row(a.coingecko!.rwaId)))));
    const prices = await t.get(UNDERLYING_ASSETS);
    expect(t.getRwaMarkets).toHaveBeenCalledTimes(1);
    expect(Object.keys(prices)).toHaveLength(17);
    expect(prices.nvidia).toEqual({ priceUsd: 129.2, change24hPct: 0.84, stale: false, at: "2026-12-14T16:07:50Z" });
  });

  it("leaves out an asset with a missing, zero or unusable price instead of guessing", async () => {
    const t = setup(ok(parseRwaMarkets([row("nvidia", { current_price: null }), row("apple", { current_price: 0 }), { ...row("tesla"), tokenized_market_data: null }, row("gold", { price_change_percentage_24h: null })])));
    expect(await t.get(UNDERLYING_ASSETS)).toEqual({ gold: expect.objectContaining({ change24hPct: null }) });
  });

  it("marks late data as stale", async () => {
    const t = setup(ok(parseRwaMarkets([row("gold", { last_updated: "2026-12-14T15:00:00Z" }), row("apple", { last_updated: null })])));
    const prices = await t.get(UNDERLYING_ASSETS);
    expect([prices.gold.stale, prices.apple.stale]).toEqual([true, true]);
  });

  it("reuses the last good prices, marked stale, for at most six hours", async () => {
    const t = setup(ok(parseRwaMarkets([row("gold")])));
    await t.get(UNDERLYING_ASSETS);
    t.getRwaMarkets.mockResolvedValue(failed);
    expect((await t.get(UNDERLYING_ASSETS)).gold).toMatchObject({ priceUsd: 129.2, stale: true });
    t.advance(6 * 3_600_000 + 1);
    expect(await t.get(UNDERLYING_ASSETS)).toEqual({});
    expect(await setup(failed).get(UNDERLYING_ASSETS)).toEqual({});
  });

  it("rejects a response that is not a list of assets", () => {
    for (const bad of [{}, [null], [{ tokenized_market_data: {} }]]) expect(() => parseRwaMarkets(bad)).toThrow(MalformedResponseError);
  });
});
