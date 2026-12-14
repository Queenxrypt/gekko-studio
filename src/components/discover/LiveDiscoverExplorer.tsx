import type { AssetSummary } from "@/lib/catalogue/discover";
import { getAssetPrices } from "@/lib/catalogue/live.server";
import { DiscoverExplorer } from "./DiscoverExplorer";

/** Server component: adds tokenised market prices. Render inside Suspense. */
export async function LiveDiscoverExplorer({ summaries }: { summaries: readonly AssetSummary[] }) {
  return <DiscoverExplorer summaries={summaries} prices={await getAssetPrices()} />;
}
