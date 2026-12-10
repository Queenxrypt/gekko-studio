import "server-only";

import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import { getAssetLiveView } from "@/lib/catalogue/live.server";
import { productLiveContext, type ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { getJupiterClient } from "@/lib/jupiter/client";
import { describeRpcError, getSolanaReader, RpcError } from "@/lib/solana/rpc";
import { createTradeService, type TradeService } from "./service";
import type { TokenState } from "./token-state";

/** Server-only wiring of the Trade service and the Trade page's initial data. */

let service: TradeService | null = null;

export function getTradeService(): TradeService {
  service ??= createTradeService({
    products: TOKENISED_PRODUCTS,
    reader: getSolanaReader(),
    jupiter: getJupiterClient(),
    getAssetLive: getAssetLiveView,
    now: Date.now,
  });
  return service;
}

export interface TradeProductData {
  coingecko: ProductLiveContext;
  tokenState: TokenState | null;
  tokenStateError: string | null;
}

/** CoinGecko identity/market context and onchain token state for one product. */
export async function getTradeProductData(product: TokenisedProduct): Promise<TradeProductData> {
  const [live, state] = await Promise.all([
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
  ]);
  return {
    coingecko: live ? productLiveContext(live, product.id) : { state: "unavailable", reason: "network" },
    ...state,
  };
}
