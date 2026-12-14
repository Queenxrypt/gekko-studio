import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { summariseSolanaMarket } from "@/lib/trade/solana-market";
import type { CoinGeckoClient } from "./client";
import { fetchSolanaMarket } from "./onchain";
import { MalformedResponseError, parseTokenPools } from "./validate";

const MINT = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

// Values from a live response read on 2026-12-14, reduced to the fields used.
const pool = (over: { attributes?: object; base?: string; quote?: string; dex?: string } = {}) => ({
  id: "solana_49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6",
  type: "pool",
  attributes: { address: "49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6", name: "NVDAx / USDC", token_price_usd: "127.9892783957", volume_usd: { h24: "821509.519143461" }, reserve_in_usd: "2267859.2787", ...over.attributes },
  relationships: {
    base_token: { data: { id: `solana_${over.base ?? MINT}`, type: "token" } },
    quote_token: { data: { id: `solana_${over.quote ?? USDC}`, type: "token" } },
    dex: { data: { id: over.dex ?? "raydium-clmm", type: "dex" } },
  },
});

describe("parseTokenPools", () => {
  it("reads liquidity, volume, venue and price", () => {
    expect(parseTokenPools({ data: [pool()] }, MINT).pools).toEqual([
      { address: "49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6", venue: "raydium-clmm", liquidityUsd: 2267859.2787, volume24hUsd: 821509.519143461, priceUsd: 127.9892783957 },
    ]);
  });

  it("drops pools for other tokens, duplicates and broken entries", () => {
    const data = [pool(), pool(), pool({ base: USDC, quote: USDC, attributes: { address: "x" } }), null, { attributes: {} }, pool({ base: USDC, quote: MINT, attributes: { address: "y" } })];
    expect(parseTokenPools({ data }, MINT).pools.map((p) => p.address)).toEqual(["49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6", "y"]);
  });

  it("keeps missing or unreadable amounts as unknown, never zero", () => {
    const { pools } = parseTokenPools({ data: [pool({ attributes: { reserve_in_usd: null, volume_usd: {}, token_price_usd: "-1" } })] }, MINT);
    expect(pools[0]).toMatchObject({ liquidityUsd: null, volume24hUsd: null, priceUsd: null });
    expect(summariseSolanaMarket({ mint: MINT, pools })).toMatchObject({ liquidityUsd: null, volume24hUsd: null, priceUsd: null });
  });

  it("rejects an unexpected body", () => {
    for (const body of [null, {}, { data: {} }]) expect(() => parseTokenPools(body, MINT)).toThrow(MalformedResponseError);
  });
});

describe("summariseSolanaMarket", () => {
  it("combines pools per venue and takes the price from the deepest pool", () => {
    const p = (address: string, venue: string, liquidityUsd: number, priceUsd: number) => ({ address, venue, liquidityUsd, volume24hUsd: 10, priceUsd });
    const s = summariseSolanaMarket({ mint: MINT, pools: [p("a", "orca", 5, 1), p("b", "orca", 50, 2), p("c", "ray", 20, 3)] });
    expect(s).toMatchObject({ liquidityUsd: 75, volume24hUsd: 30, priceUsd: 2 });
    expect(Object.fromEntries(s.venues)).toEqual({ orca: 55, ray: 20 });
  });
});

describe("fetchSolanaMarket", () => {
  it("asks only for a valid Solana mint", async () => {
    const get = vi.fn(async (_path: string, _query: unknown, parse: (j: unknown) => unknown) => parse({ data: [pool()] }));
    const client = { get } as unknown as CoinGeckoClient;
    expect((await fetchSolanaMarket(client, MINT)).pools).toHaveLength(1);
    expect(get.mock.calls[0][0]).toBe(`/onchain/networks/solana/tokens/${MINT}/pools`);
    await expect(fetchSolanaMarket(client, "../x")).rejects.toThrow();
  });
});
