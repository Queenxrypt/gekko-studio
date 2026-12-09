import type { AssetSummary } from "@/lib/catalogue/discover";
import { getLiveSummaries } from "@/lib/catalogue/live.server";
import { DiscoverExplorer } from "./DiscoverExplorer";

/** Server component: adds live CoinGecko check results. Render inside Suspense. */
export async function LiveDiscoverExplorer({ summaries }: { summaries: readonly AssetSummary[] }) {
  const liveSummaries = await getLiveSummaries();
  return <DiscoverExplorer summaries={summaries} liveSummaries={liveSummaries} />;
}
