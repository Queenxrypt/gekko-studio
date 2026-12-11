import "server-only";

import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import { LAST_GOOD_MAX_AGE_MS } from "@/lib/catalogue/mapping-check";
import type { Fetched } from "@/lib/coingecko/errors";
import type { CoinMarket } from "@/lib/coingecko/validate";
import { describeRpcError, type RpcErrorKind } from "@/lib/solana/rpc";
import { isSolanaAddress } from "@/lib/trade/tokens";
import { buildPortfolio, heldProductIds, identifyMint, type BaseMarket, type Portfolio, type Settled } from "./model";
import type { PortfolioReader, ReadResult } from "./reader";

type MintRead = Extract<Awaited<ReturnType<PortfolioReader["readMints"]>>, { ok: true }>["value"];

/**
 * Portfolio orchestration with injected dependencies (tested without the
 * network): read balances, read the held mints with the Clock, fetch
 * CoinGecko prices for recognised holdings, then build the read-only view.
 */

/** CoinGecko coin IDs for the two base assets Portfolio values (sorted, so they share a cache entry). */
const BASE_COIN_IDS = ["solana", "usd-coin"] as const;

export interface BaseLastGood {
  markets: CoinMarket[];
  fetchedAt: string;
  storedAtMs: number;
}

export interface PortfolioDeps {
  reader: PortfolioReader;
  getProductContexts(productIds: readonly string[]): Promise<Map<string, ProductLiveContext>>;
  getBaseMarkets(ids: readonly string[]): Promise<Fetched<CoinMarket[]>>;
  /** Per-process memory of the last successful SOL/USDC prices. */
  baseLastGood: { current: BaseLastGood | null };
  now(): number;
}

export type PortfolioResult =
  | { ok: true; portfolio: Portfolio }
  | { ok: false; status: number; error: string; message: string };

function toSettled<T>(r: ReadResult<T>): Settled<T> {
  return r.ok ? r : { ok: false, message: describeRpcError(r.kind) };
}

function rpcFailure(kind: RpcErrorKind): PortfolioResult {
  return { ok: false, status: kind === "rate-limited" ? 429 : 502, error: `rpc-${kind}`, message: describeRpcError(kind) };
}

/** SOL and USDC prices: live, the last good result marked stale (at most 6 hours old), or unavailable. */
export function resolveBaseMarkets(
  fetched: Fetched<CoinMarket[]>,
  lastGood: { current: BaseLastGood | null },
  nowMs: number,
): { sol: BaseMarket; usdc: BaseMarket } {
  const pick = (markets: CoinMarket[], id: string) => markets.find((m) => m.id === id) ?? null;
  if (fetched.ok) {
    lastGood.current = { markets: fetched.data, fetchedAt: fetched.fetchedAt, storedAtMs: nowMs };
    const one = (id: string): BaseMarket => {
      const m = pick(fetched.data, id);
      return m ? { state: "live", market: m, fetchedAt: fetched.fetchedAt } : { state: "unavailable", reason: "malformed" };
    };
    return { sol: one("solana"), usdc: one("usd-coin") };
  }
  const prev = lastGood.current && nowMs - lastGood.current.storedAtMs <= LAST_GOOD_MAX_AGE_MS ? lastGood.current : null;
  const one = (id: string): BaseMarket => {
    const m = prev ? pick(prev.markets, id) : null;
    return m && prev
      ? { state: "stale", market: m, fetchedAt: prev.fetchedAt, failedAt: fetched.failedAt, reason: fetched.failure.kind }
      : { state: "unavailable", reason: fetched.failure.kind };
  };
  return { sol: one("solana"), usdc: one("usd-coin") };
}

export function createPortfolioService(deps: PortfolioDeps) {
  return {
    async read(owner: unknown): Promise<PortfolioResult> {
      if (!isSolanaAddress(owner)) return { ok: false, status: 400, error: "bad-owner", message: "That is not a Solana address." };
      const readAt = new Date(deps.now()).toISOString();
      const balances = await deps.reader.readBalances(owner);
      const failed = [balances.sol, balances.token, balances.token2022].filter((r): r is { ok: false; kind: RpcErrorKind } => !r.ok);
      if (failed.length === 3) return rpcFailure(failed[0].kind);

      const owned = [...(balances.token.ok ? balances.token.value : []), ...(balances.token2022.ok ? balances.token2022.value : [])];
      // Mints worth reading: non-zero balances, recognised ones first (the read is capped for very large wallets).
      const nonZero = owned.filter((m) => BigInt(m.totalRaw) > BigInt(0));
      const ordered = [
        ...nonZero.filter((m) => identifyMint(m.mint).kind !== "unrecognised"),
        ...nonZero.filter((m) => identifyMint(m.mint).kind === "unrecognised"),
      ].map((m) => m.mint);
      const mints: Settled<MintRead> =
        ordered.length === 0 ? { ok: true, value: { states: new Map(), slot: null } } : toSettled(await deps.reader.readMints(ordered));

      const productIds = heldProductIds(owned.map((m) => m.mint));
      const [products, baseFetched] = await Promise.all([
        productIds.length > 0 ? deps.getProductContexts(productIds) : Promise.resolve(new Map<string, ProductLiveContext>()),
        deps.getBaseMarkets(BASE_COIN_IDS),
      ]);

      const portfolio = buildPortfolio({
        owner,
        readAt,
        sol: toSettled(balances.sol),
        token: toSettled(balances.token),
        token2022: toSettled(balances.token2022),
        mints,
        products,
        baseMarkets: resolveBaseMarkets(baseFetched, deps.baseLastGood, deps.now()),
      });
      return { ok: true, portfolio };
    },
  };
}
