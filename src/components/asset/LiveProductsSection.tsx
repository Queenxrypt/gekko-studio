import type { AssetSummary } from "@/lib/catalogue/discover";
import { getAssetLiveView } from "@/lib/catalogue/live.server";
import { ProductsSection } from "./ProductsSection";

/** Server component: resolves live CoinGecko data at request time. Render inside Suspense. */
export async function LiveProductsSection({ summary }: { summary: AssetSummary }) {
  const live = await getAssetLiveView(summary.asset.id);
  return <ProductsSection summary={summary} live={live} />;
}
