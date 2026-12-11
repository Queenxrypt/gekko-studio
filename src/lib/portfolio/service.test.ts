import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import type { Fetched } from "@/lib/coingecko/errors";
import type { CoinMarket } from "@/lib/coingecko/validate";
import { RpcError, type RpcCall } from "@/lib/solana/rpc";
import { CLOCK_SYSVAR } from "@/lib/trade/token-state";
import { readPortfolioResponse } from "./client-api";
import { createPortfolioReader, MAX_MINT_CALLS, MINTS_PER_CALL } from "./reader";
import { createPortfolioService, resolveBaseMarkets, type BaseLastGood, type PortfolioDeps } from "./service";
import {
  CAPTURED_EMPTY_OWNER,
  RPC_EMPTY_BALANCE,
  RPC_EMPTY_TOKEN2022_ACCOUNTS,
  RPC_EMPTY_TOKEN_ACCOUNTS,
  RPC_MINTS_WITH_CLOCK,
} from "./test-fixtures";

const NOW = Date.parse("2026-12-10T12:00:00.000Z");
const T22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const AAPLX = "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp";

const coin = (id: string, price: number): CoinMarket => ({
  id,
  symbol: id,
  name: id,
  currentPrice: price,
  marketCap: null,
  totalVolume: null,
  high24h: null,
  low24h: null,
  priceChangePercentage24h: null,
  lastUpdated: "2026-12-10T11:59:00.000Z",
});
const BASE_OK: Fetched<CoinMarket[]> = { ok: true, data: [coin("solana", 150), coin("usd-coin", 1)], fetchedAt: "2026-12-10T12:00:00.000Z" };
const BASE_FAIL: Fetched<CoinMarket[]> = { ok: false, failure: { kind: "rate-limited", status: 429, errorCode: null }, failedAt: "2026-12-10T12:05:00.000Z" };

/** An RPC that answers with the captured empty-wallet responses. */
function capturedRpc(overrides: Partial<Record<string, () => unknown>> = {}): RpcCall & { calls: [string, unknown[]][] } {
  const calls: [string, unknown[]][] = [];
  const fn = (async (method: string, params: unknown[]) => {
    calls.push([method, params]);
    const o = overrides[method === "getTokenAccountsByOwner" ? `${method}:${(params[1] as { programId: string }).programId}` : method];
    if (o) return o();
    if (method === "getBalance") return RPC_EMPTY_BALANCE;
    if (method === "getTokenAccountsByOwner") {
      return (params[1] as { programId: string }).programId === T22 ? RPC_EMPTY_TOKEN2022_ACCOUNTS : RPC_EMPTY_TOKEN_ACCOUNTS;
    }
    throw new Error(`unexpected ${method}`);
  }) as RpcCall & { calls: [string, unknown[]][] };
  fn.calls = calls;
  return fn;
}

function deps(rpc: RpcCall, over: Partial<PortfolioDeps> = {}): PortfolioDeps {
  return {
    reader: createPortfolioReader(rpc, () => new Date(NOW)),
    getProductContexts: vi.fn(async () => new Map<string, ProductLiveContext>()),
    getBaseMarkets: vi.fn(async () => BASE_OK),
    baseLastGood: { current: null },
    now: () => NOW,
    ...over,
  };
}

describe("portfolio service (captured empty-wallet RPC responses)", () => {
  it("rejects anything that is not a Solana address without reading", async () => {
    const rpc = capturedRpc();
    for (const bad of [undefined, "", "not-an-address", 42, "0OIl" + "1".repeat(40)]) {
      expect(await createPortfolioService(deps(rpc)).read(bad)).toMatchObject({ ok: false, status: 400 });
    }
    expect(rpc.calls).toEqual([]);
  });

  it("reads the empty wallet as a genuine zero with a $0.00 headline, and needs no mint read", async () => {
    const rpc = capturedRpc();
    const d = deps(rpc);
    const r = await createPortfolioService(d).read(CAPTURED_EMPTY_OWNER);
    if (!r.ok) throw new Error(r.message);
    expect(r.portfolio.balancesComplete).toBe(true);
    expect(r.portfolio.totals.headlineCents).toBe("0");
    expect(rpc.calls.map(([m]) => m).sort()).toEqual(["getBalance", "getTokenAccountsByOwner", "getTokenAccountsByOwner"]);
    expect(d.getProductContexts).not.toHaveBeenCalled();
    // The response survives the browser-side validator unchanged.
    expect(readPortfolioResponse(JSON.parse(JSON.stringify(r)))).toEqual(r.portfolio);
  });

  it("all three balance reads failing is an error, not an empty wallet", async () => {
    const fail = () => {
      throw new RpcError("not-configured", "x");
    };
    const rpc: RpcCall = async () => fail();
    const r = await createPortfolioService(deps(rpc)).read(CAPTURED_EMPTY_OWNER);
    expect(r).toMatchObject({ ok: false, status: 502, error: "rpc-not-configured", message: expect.stringMatching(/not configured/) });
  });

  it("one failed program read gives a partial portfolio with no headline", async () => {
    const rpc = capturedRpc({
      [`getTokenAccountsByOwner:${T22}`]: () => {
        throw new RpcError("rate-limited", "x");
      },
    });
    const r = await createPortfolioService(deps(rpc)).read(CAPTURED_EMPTY_OWNER);
    if (!r.ok) throw new Error(r.message);
    expect(r.portfolio.reads.token2022).toMatchObject({ ok: false, message: expect.stringMatching(/busy|rate/i) });
    expect(r.portfolio.totals.headlineCents).toBeNull();
  });

  it("a malformed balance response is a failed read, not zero", async () => {
    const rpc = capturedRpc({ getBalance: () => ({ value: "lots" }) });
    const r = await createPortfolioService(deps(rpc)).read(CAPTURED_EMPTY_OWNER);
    if (!r.ok) throw new Error(r.message);
    expect(r.portfolio.reads.sol.ok).toBe(false);
    expect(r.portfolio.holdings.some((h) => h.identity.kind === "sol")).toBe(false);
  });

  it("reads held mints with the Clock in the same call and fetches the held product's CoinGecko context", async () => {
    // Constructed token account (not captured: no real non-empty wallet was read); the mint read is the captured response.
    const account = {
      context: { slot: 1 },
      value: [
        {
          pubkey: "11111111111111111111111111111111",
          account: { owner: T22, data: { parsed: { type: "account", info: { mint: AAPLX, owner: CAPTURED_EMPTY_OWNER, state: "initialized", tokenAmount: { amount: "100000000", decimals: 8 } } } } },
        },
      ],
    };
    const captured = RPC_MINTS_WITH_CLOCK as { context: unknown; value: unknown[] };
    const rpc = capturedRpc({
      [`getTokenAccountsByOwner:${T22}`]: () => account,
      getMultipleAccounts: () => ({ context: captured.context, value: [captured.value[0], captured.value[6]] }),
    });
    const getProductContexts = vi.fn(async (): Promise<Map<string, ProductLiveContext>> => new Map([["apple-xstocks-aaplx", { state: "not-integrated" }]]));
    const r = await createPortfolioService(deps(rpc, { getProductContexts })).read(CAPTURED_EMPTY_OWNER);
    if (!r.ok) throw new Error(r.message);
    const mintCall = rpc.calls.find(([m]) => m === "getMultipleAccounts");
    expect(mintCall?.[1][0]).toEqual([AAPLX, CLOCK_SYSVAR]);
    expect(getProductContexts).toHaveBeenCalledWith(["apple-xstocks-aaplx"]);
    expect(r.portfolio.holdings.find((h) => h.mint === AAPLX)).toMatchObject({ amount: "1.0038023", valueCents: null, price: { state: "none" } });
    expect(r.portfolio.slot).toBe(479797969);
    expect(r.portfolio.totals.headlineCents).toBeNull();
  });
});

describe("reader mint chunking", () => {
  it("reads at most 99 mints plus the Clock per call, and caps the number of calls", async () => {
    const sizes: number[] = [];
    const rpc: RpcCall = async (_m, params) => {
      const keys = params[0] as string[];
      sizes.push(keys.length);
      expect(keys[keys.length - 1]).toBe(CLOCK_SYSVAR);
      const clock = (RPC_MINTS_WITH_CLOCK as { value: unknown[] }).value[6];
      return { value: [...keys.slice(0, -1).map(() => null), clock] };
    };
    const mints = Array.from({ length: MINTS_PER_CALL * MAX_MINT_CALLS + 5 }, (_, i) => `mint${i}`);
    const r = await createPortfolioReader(rpc).readMints(mints);
    expect(sizes).toEqual([100, 100, 100]);
    if (!r.ok) throw new Error("expected ok");
    expect(r.value.states.size).toBe(MINTS_PER_CALL * MAX_MINT_CALLS);
    expect(r.value.states.get("mint0")).toEqual({ ok: false, reason: "mint account not found" });
  });
});

describe("SOL/USDC price memory", () => {
  it("live on success; on failure the last good price is stale for up to 6 hours, then unavailable", () => {
    const memory: { current: BaseLastGood | null } = { current: null };
    expect(resolveBaseMarkets(BASE_FAIL, memory, NOW).sol).toEqual({ state: "unavailable", reason: "rate-limited" });
    expect(resolveBaseMarkets(BASE_OK, memory, NOW).sol.state).toBe("live");
    const stale = resolveBaseMarkets(BASE_FAIL, memory, NOW + 60_000);
    expect(stale.usdc).toMatchObject({ state: "stale", fetchedAt: BASE_OK.ok ? BASE_OK.fetchedAt : "", failedAt: "2026-12-10T12:05:00.000Z" });
    expect(resolveBaseMarkets(BASE_FAIL, memory, NOW + 6 * 3600_000 + 1).sol.state).toBe("unavailable");
  });

  it("a coin missing from a successful response is unavailable, not guessed", () => {
    const ok: Fetched<CoinMarket[]> = { ok: true, data: [coin("solana", 150)], fetchedAt: "t" };
    expect(resolveBaseMarkets(ok, { current: null }, NOW).usdc).toEqual({ state: "unavailable", reason: "malformed" });
  });
});
