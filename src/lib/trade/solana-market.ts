import type { CoinGeckoErrorKind } from "@/lib/coingecko/errors";

/**
 * Solana-only market data for one mint: the pools that actually trade it on
 * Solana (purchase check G5). CoinGecko's general 24h volume covers every
 * network and exchange, so it says nothing about how well a token trades here.
 */

export interface SolanaPool {
  address: string;
  /** Venue identifier as returned, e.g. "raydium-clmm". */
  venue: string;
  /** Value of both sides of the pool in USD, or null when not reported. */
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  /** Price of this product's token in the pool. */
  priceUsd: number | null;
}

export interface SolanaMarket {
  mint: string;
  pools: SolanaPool[];
}

export type SolanaMarketContext =
  | { state: "live"; market: SolanaMarket; fetchedAt: string }
  | { state: "unavailable"; reason: CoinGeckoErrorKind | "not-requested" };

export interface SolanaMarketSummary {
  /** Sum over pools that report a value. Null when none does. */
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  /** Venue -> combined reported liquidity. */
  venues: ReadonlyMap<string, number>;
  /** Price in the deepest pool that reports one. */
  priceUsd: number | null;
}

const sum = (values: (number | null)[]): number | null => {
  const known = values.filter((v): v is number => v !== null);
  return known.length === 0 ? null : known.reduce((a, b) => a + b, 0);
};

export function summariseSolanaMarket(market: SolanaMarket): SolanaMarketSummary {
  const venues = new Map<string, number>();
  for (const p of market.pools) if (p.liquidityUsd !== null) venues.set(p.venue, (venues.get(p.venue) ?? 0) + p.liquidityUsd);
  const deepest = market.pools
    .filter((p) => p.liquidityUsd !== null && p.priceUsd !== null && p.priceUsd > 0)
    .sort((a, b) => (b.liquidityUsd as number) - (a.liquidityUsd as number))[0];
  return {
    liquidityUsd: sum(market.pools.map((p) => p.liquidityUsd)),
    volume24hUsd: sum(market.pools.map((p) => p.volume24hUsd)),
    venues,
    priceUsd: deepest?.priceUsd ?? null,
  };
}
