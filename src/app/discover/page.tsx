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
          <strong className="text-ink">About these products.</strong> Each one
          is a token on Solana from a separate issuer that tracks an asset. This
          is a starting selection, not every tokenised asset on Solana.
        </p>
        <p>
          <strong className="text-ink">Not investment advice.</strong> Gekko
          Studio does not rank or recommend products. Being listed here isn’t a
          recommendation or a sign that you can buy something.
        </p>
      </aside>
    </PageFrame>
  );
}
