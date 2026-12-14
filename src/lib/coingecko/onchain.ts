import "server-only";

import type { SolanaMarket } from "@/lib/trade/solana-market";
import { isSolanaAddress } from "@/lib/trade/tokens";
import type { CoinGeckoClient } from "./client";
import { parseTokenPools } from "./validate";

/**
 * GET /onchain/networks/solana/tokens/{mint}/pools
 *   The top 20 Solana pools for one mint (first page only), so totals can be
 *   lower than the real ones, not higher. GeckoTerminal data: show
 *   OnchainAttribution next to it.
 */
export async function fetchSolanaMarket(client: CoinGeckoClient, mint: string): Promise<SolanaMarket> {
  if (!isSolanaAddress(mint)) throw new Error("Invalid Solana mint");
  return client.get(`/onchain/networks/solana/tokens/${mint}/pools`, {}, (json) => parseTokenPools(json, mint));
}
