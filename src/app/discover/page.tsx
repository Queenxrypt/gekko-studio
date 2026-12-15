import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscoverExplorer } from "@/components/discover/DiscoverExplorer";
import { LiveDiscoverExplorer } from "@/components/discover/LiveDiscoverExplorer";
import { DiscoverHero } from "@/components/discover/DiscoverHero";
import { PageFrame } from "@/components/shell/PageFrame";
import { getAssetSummaries } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Discover | Gekko Studio" };

export default function DiscoverPage() {
  const summaries = getAssetSummaries();
  return (
    <>
      {/* Full width, outside the frame, so its arcs can reach the window edge. */}
      <DiscoverHero />
      <PageFrame>
        <Suspense fallback={<DiscoverExplorer summaries={summaries} />}>
          <LiveDiscoverExplorer summaries={summaries} />
        </Suspense>
      </PageFrame>
    </>
  );
}
