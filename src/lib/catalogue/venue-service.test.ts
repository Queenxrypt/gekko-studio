import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { Fetched } from "@/lib/coingecko/errors";
import type { RwaTickers } from "@/lib/coingecko/rwa";
import { COIN_MARKETS_APPLE_RESPONSE, RWA_APPLE_RESPONSE, RWA_APPLE_TICKERS_RESPONSE } from "@/lib/coingecko/test-fixtures";
import { parseCoinMarkets, parseRwaDetail, parseRwaTickers } from "@/lib/coingecko/validate";
import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "./catalogue";
import { composeLiveView } from "./mapping-check";
import { createVenueService } from "./venue-service";
import type { VenueLastGood } from "./venues";

const T0 = Date.parse("2026-12-09T17:10:00.000Z");
const AT = new Date(T0).toISOString();
const appleAsset = UNDERLYING_ASSETS.find((a) => a.id === "apple")!;
/** An asset with no CoinGecko link, so live data is not integrated. */
const unlinkedAsset = { ...UNDERLYING_ASSETS[0], id: "unlinked", coingecko: undefined };
const apple = TOKENISED_PRODUCTS.filter((p) => p.assetId === "apple");
const live = composeLiveView(
  "apple",
  apple,
  { ok: true, data: parseRwaDetail(RWA_APPLE_RESPONSE), fetchedAt: AT },
  { ok: true, data: parseCoinMarkets(COIN_MARKETS_APPLE_RESPONSE), fetchedAt: AT },
);
const ok: Fetched<RwaTickers> = {
  ok: true,
  data: { tickers: parseRwaTickers(RWA_APPLE_TICKERS_RESPONSE).tickers, invalidTickerCount: 0, truncated: false },
  fetchedAt: AT,
};
const fail: Fetched<RwaTickers> = { ok: false, failure: { kind: "rate-limited", status: 429, errorCode: null }, failedAt: AT };

function setup() {
  let now = T0;
  const deps = {
    getRwaTickers: vi.fn(async () => ok),
    now: () => now,
    lastGood: new Map<string, VenueLastGood>(),
  };
  return { deps, service: createVenueService(deps), advance: (ms: number) => (now += ms) };
}

describe("venue service", () => {
  it("makes no request for assets without live integration", async () => {
    const { deps, service } = setup();
    expect(await service(unlinkedAsset, { state: "not-integrated" })).toEqual({ state: "not-integrated" });
    expect(deps.getRwaTickers).not.toHaveBeenCalled();
  });

  it("makes no request when live identity data is unavailable", async () => {
    const { deps, service } = setup();
    const view = await service(appleAsset, { state: "unavailable", rwaId: "apple", failedAt: AT, reason: "auth" });
    expect(view).toEqual({ state: "unavailable", failedAt: AT, reason: "auth" });
    expect(deps.getRwaTickers).not.toHaveBeenCalled();
  });

  it("makes no request when no product matched", async () => {
    const { deps, service } = setup();
    if (live.state !== "live") throw new Error("expected live");
    const noneMatched = {
      ...live,
      products: Object.fromEntries(Object.entries(live.products).map(([id, v]) => [id, { ...v, check: { status: "not-found" as const }, market: null }])),
    };
    const view = await service(appleAsset, noneMatched);
    expect(deps.getRwaTickers).not.toHaveBeenCalled();
    expect(view).toMatchObject({ state: "live", byProduct: {} });
  });

  it("fetches once per asset and attributes venues", async () => {
    const { deps, service } = setup();
    const view = await service(appleAsset, live);
    expect(deps.getRwaTickers).toHaveBeenCalledWith("apple");
    expect(view.state).toBe("live");
  });

  it("serves earlier venues as stale after a later failure", async () => {
    const { deps, service, advance } = setup();
    await service(appleAsset, live);
    advance(60_000);
    deps.getRwaTickers.mockResolvedValueOnce(fail);
    expect(await service(appleAsset, live)).toMatchObject({ state: "stale", reason: "rate-limited" });
  });

  it("is unavailable on a first failure", async () => {
    const { deps, service } = setup();
    deps.getRwaTickers.mockResolvedValueOnce(fail);
    expect(await service(appleAsset, live)).toMatchObject({ state: "unavailable", reason: "rate-limited" });
  });
});
