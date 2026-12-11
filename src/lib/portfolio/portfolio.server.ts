import "server-only";

import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import { getAssetLiveView } from "@/lib/catalogue/live.server";
import { productLiveContext, type ProductLiveContext } from "@/lib/catalogue/live-types";
import { getCoinMarkets } from "@/lib/coingecko/cached";
import { createRpcCall } from "@/lib/solana/rpc";
import { createPortfolioReader } from "./reader";
import { createPortfolioService, type BaseLastGood } from "./service";

/**
 * Server-only wiring for Portfolio: the same SOLANA_RPC_URL client as Trade
 * (no fallback endpoint) and the same cached CoinGecko reads as Discover.
 */

async function getProductContexts(productIds: readonly string[]): Promise<Map<string, ProductLiveContext>> {
  const byAsset = new Map<string, string[]>();
  for (const id of productIds) {
    const product = TOKENISED_PRODUCTS.find((p) => p.id === id);
    if (product) byAsset.set(product.assetId, [...(byAsset.get(product.assetId) ?? []), id]);
  }
  const out = new Map<string, ProductLiveContext>();
  await Promise.all(
    [...byAsset.entries()].map(async ([assetId, ids]) => {
      const view = await getAssetLiveView(assetId);
      for (const id of ids) out.set(id, productLiveContext(view, id));
    }),
  );
  return out;
}

const baseLastGood: { current: BaseLastGood | null } = { current: null };

let service: ReturnType<typeof createPortfolioService> | null = null;

export function getPortfolioService() {
  service ??= createPortfolioService({
    reader: createPortfolioReader(createRpcCall()),
    getProductContexts,
    getBaseMarkets: (ids) => getCoinMarkets(ids),
    baseLastGood,
    now: () => Date.now(),
  });
  return service;
}
