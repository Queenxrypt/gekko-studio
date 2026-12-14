import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscoverExplorer } from "@/components/discover/DiscoverExplorer";
import { LiveDiscoverExplorer } from "@/components/discover/LiveDiscoverExplorer";
import { DiscoverHero } from "@/components/discover/DiscoverHero";
import { KeyTerms } from "@/components/education/KeyTerms";
import { PageFrame } from "@/components/shell/PageFrame";
import { getAssetSummaries } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Discover | Gekko Studio" };

export default function DiscoverPage() {
  const summaries = getAssetSummaries();
  return (
    <PageFrame>
      <DiscoverHero />
      <KeyTerms
        className="mt-5"
        terms={["tokenised-product", "issuer", "wallet", "network", "mint", "liquidity", "market-cap", "swap", "slippage"]}
      />
      <Suspense fallback={<DiscoverExplorer summaries={summaries} />}>
        <LiveDiscoverExplorer summaries={summaries} />
      </Suspense>
      <aside className="mt-12 grid gap-4 border-t border-line pt-6 text-sm text-ink-muted md:grid-cols-2">
        <p>
          <strong className="text-ink">About this catalogue.</strong> Product
          and issuer counts come from Gekko Studio’s research mapping. Live
          CoinGecko checks match each product by its exact Solana mint, and
          live market data appears on the asset page. Only Solana products are
          shown, and this is a starting selection, not every tokenised asset
          on Solana.
        </p>
        <p>
          <strong className="text-ink">Not investment advice.</strong> Gekko
          Studio does not rank or recommend products. A product appearing here
          does not mean you can buy it.
        </p>
      </aside>
    </PageFrame>
  );
}
