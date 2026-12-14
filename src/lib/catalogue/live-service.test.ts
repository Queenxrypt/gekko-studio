import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { Fetched } from "@/lib/coingecko/errors";
import { COIN_MARKETS_APPLE_RESPONSE, RWA_APPLE_RESPONSE } from "@/lib/coingecko/test-fixtures";
import { parseCoinMarkets, parseRwaDetail, type CoinMarket, type RwaDetail } from "@/lib/coingecko/validate";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import { createLiveService } from "./live-service";
import type { LastGood } from "./mapping-check";

const appleAsset = UNDERLYING_ASSETS.find((a) => a.id === "apple")!;
/** An asset with no CoinGecko link, so live data is not integrated. */
const unlinkedAsset = { ...UNDERLYING_ASSETS[0], id: "unlinked", coingecko: undefined };
const appleProducts = TOKENISED_PRODUCTS.filter((p) => p.assetId === "apple");
const T0 = Date.parse("2026-12-09T14:35:00.000Z");

const rwaOk: Fetched<RwaDetail> = {
  ok: true,
  data: parseRwaDetail(RWA_APPLE_RESPONSE),
  fetchedAt: new Date(T0).toISOString(),
};
const marketsOk: Fetched<CoinMarket[]> = {
  ok: true,
  data: parseCoinMarkets(COIN_MARKETS_APPLE_RESPONSE),
  fetchedAt: new Date(T0).toISOString(),
};
const rwaFail: Fetched<RwaDetail> = {
  ok: false,
  failure: { kind: "rate-limited", status: 429, errorCode: null },
  failedAt: new Date(T0 + 120_000).toISOString(),
};

function setup() {
  let now = T0;
  const deps = {
    getRwaDetail: vi.fn(async () => rwaOk),
    getCoinMarkets: vi.fn(async () => marketsOk),
    now: () => now,
    lastGood: new Map<string, LastGood>(),
  };
  return { deps, service: createLiveService(deps), advance: (ms: number) => (now += ms) };
}

describe("live service", () => {
  it("does not call CoinGecko for assets without live integration", async () => {
    const { deps, service } = setup();
    expect(await service(unlinkedAsset, [])).toEqual({ state: "not-integrated" });
    expect(deps.getRwaDetail).not.toHaveBeenCalled();
  });

  it("fetches the RWA, then markets for the matched token ids only", async () => {
    const { deps, service } = setup();
    const view = await service(appleAsset, appleProducts);
    expect(view.state).toBe("live");
    expect(deps.getRwaDetail).toHaveBeenCalledWith("apple");
    expect(deps.getCoinMarkets).toHaveBeenCalledWith([
      "apple-backpack-securities",
      "apple-ondo-tokenized-stock",
      "apple-securitize-tokenized-stock",
      "apple-xstock",
    ]);
  });

  it("skips the markets request when nothing matched", async () => {
    const { deps, service } = setup();
    const empty: Fetched<RwaDetail> = { ...rwaOk, ok: true, data: { ...rwaOk.data, tokens: [] } } as Fetched<RwaDetail>;
    deps.getRwaDetail.mockResolvedValueOnce(empty);
    const view = await service(appleAsset, appleProducts);
    expect(deps.getCoinMarkets).not.toHaveBeenCalled();
    if (view.state !== "live") throw new Error("expected live");
    expect(Object.values(view.products).every((p) => p.check.status === "not-found")).toBe(true);
  });

  it("is unavailable on first failure: the page falls back to curated data", async () => {
    const { deps, service } = setup();
    deps.getRwaDetail.mockResolvedValueOnce(rwaFail);
    expect(await service(appleAsset, appleProducts)).toMatchObject({
      state: "unavailable",
      reason: "rate-limited",
    });
  });

  it("serves the last good result as stale after a later failure", async () => {
    const { deps, service, advance } = setup();
    await service(appleAsset, appleProducts);
    advance(120_000);
    deps.getRwaDetail.mockResolvedValueOnce(rwaFail);
    const view = await service(appleAsset, appleProducts);
    expect(view).toMatchObject({ state: "stale", fetchedAt: rwaOk.ok ? rwaOk.fetchedAt : "", reason: "rate-limited" });
  });

  it("stops serving stale data after the maximum age", async () => {
    const { deps, service, advance } = setup();
    await service(appleAsset, appleProducts);
    advance(6 * 60 * 60 * 1000 + 1);
    deps.getRwaDetail.mockResolvedValueOnce(rwaFail);
    expect((await service(appleAsset, appleProducts)).state).toBe("unavailable");
  });
});
