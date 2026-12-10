import type { TokenisedProduct, UnderlyingAsset } from "@/lib/catalogue/types";
import { getTradeProductData } from "@/lib/trade/trade.server";
import { TradeView } from "./TradeView";

/** Server component: reads CoinGecko context and onchain token state, then hands off to the client. */
export async function LiveTrade({ product, asset }: { product: TokenisedProduct; asset: UnderlyingAsset }) {
  const data = await getTradeProductData(product);
  return <TradeView product={product} asset={asset} initial={data} />;
}
