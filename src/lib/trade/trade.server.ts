import "server-only";

import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import { getAssetLiveView } from "@/lib/catalogue/live.server";
import { productLiveContext, type ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { getSolanaMarket } from "@/lib/coingecko/cached";
import { getJupiterClient } from "@/lib/jupiter/client";
import { createRpcCall, describeRpcError, getSolanaReader, RpcError } from "@/lib/solana/rpc";
import { getOrderStore } from "./order-store";
import { createTradeService, type TradeService } from "./service";
import type { SolanaMarketContext } from "./solana-market";
import type { TokenState } from "./token-state";
import { createTransactionVerifier } from "./verifier.server";

/** Server-only wiring of the Trade service and the Trade page's initial data. */

async function readSolanaMarket(mint: string): Promise<SolanaMarketContext> {
  const result = await getSolanaMarket(mint);
  return result.ok ? { state: "live", market: result.data, fetchedAt: result.fetchedAt } : { state: "unavailable", reason: result.failure.kind };
}

let service: TradeService | null = null;

export function getTradeService(): TradeService {
  service ??= createTradeService({
    products: TOKENISED_PRODUCTS,
    reader: getSolanaReader(),
    jupiter: getJupiterClient(),
    getAssetLive: getAssetLiveView,
    getSolanaMarket: readSolanaMarket,
    orderStore: getOrderStore(),
    verifier: createTransactionVerifier(createRpcCall()),
    now: Date.now,
  });
  return service;
}

export interface TradeProductData {
  coingecko: ProductLiveContext;
  solanaMarket: SolanaMarketContext;
  tokenState: TokenState | null;
  tokenStateError: string | null;
}

/** CoinGecko identity/market context and onchain token state for one product. */
export async function getTradeProductData(product: TokenisedProduct): Promise<TradeProductData> {
  const [live, state, solanaMarket] = await Promise.all([
    getAssetLiveView(product.assetId).catch(() => null),
    getSolanaReader()
      .readTokenState(product.mint)
      .then(
        (tokenState) => ({ tokenState, tokenStateError: null }),
        (error: unknown) => ({
          tokenState: null,
          tokenStateError: error instanceof RpcError ? describeRpcError(error.kind) : "Token state could not be read.",
        }),
      ),
    readSolanaMarket(product.mint).catch((): SolanaMarketContext => ({ state: "unavailable", reason: "network" })),
  ]);
  return {
    coingecko: live ? productLiveContext(live, product.id) : { state: "unavailable", reason: "network" },
    solanaMarket,
    ...state,
  };
}
