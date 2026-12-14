import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CompareView } from "@/components/compare/CompareView";
import { LiveCompare } from "@/components/compare/LiveCompare";
import { KeyTerms } from "@/components/education/KeyTerms";
import { PageFrame } from "@/components/shell/PageFrame";
import { getListedProducts, getRecordedProductsForAsset, getUnderlyingAssets } from "@/lib/catalogue";
import { buildComparison, compareAssetOptions, type CompareAssetOption } from "@/lib/compare/model";
import { getSection } from "@/lib/sections";

export const metadata: Metadata = { title: "Compare | Gekko Studio" };

export default function ComparePage(props: PageProps<"/compare">) {
  const section = getSection("compare");
  const options = compareAssetOptions(getUnderlyingAssets(), getListedProducts());

  return (
    <PageFrame>
      <Link href="/discover" className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-cherry">
        <span aria-hidden="true">←</span> Discover
      </Link>
      <header className="relative mt-4 overflow-hidden rounded-[2.25rem] bg-stone px-6 py-10 sm:px-10">
        <div aria-hidden="true" className="absolute -top-16 -right-16 size-56 rounded-full bg-blush" />
        <div aria-hidden="true" className="absolute -right-4 -bottom-20 size-40 rounded-full bg-butter" />
        <div className="relative">
          <h1 className="font-display text-5xl font-extrabold tracking-[-0.045em] sm:text-7xl">{section.name}</h1>
          <p className="mt-3 max-w-[48ch] text-lg">{section.purpose}</p>
          <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
            Different issuers can offer tokens that track the same asset. Put them side by side to see who issues each
            one, its Solana mint, its own market data and where it trades. Facts only: nothing is ranked or scored.
          </p>
        </div>
      </header>
      <KeyTerms className="mt-5" terms={["issuer", "mint", "liquidity", "market-cap"]} />

      <Suspense fallback={<CompareView options={options} activeAssetId={null} model={null} />}>
        <CompareForAsset options={options} searchParams={props.searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function CompareForAsset({
  options,
  searchParams,
}: {
  options: readonly CompareAssetOption[];
  searchParams: PageProps<"/compare">["searchParams"];
}) {
  const { asset } = await searchParams;
  const assetId = typeof asset === "string" ? asset : null;
  if (assetId === null) return <CompareView options={options} activeAssetId={null} model={null} />;

  const known = getUnderlyingAssets().find((a) => a.id === assetId);
  if (!known) return <CompareView options={options} activeAssetId={assetId} model={null} />;

  // Curated data first; live CoinGecko data streams in.
  const curated = buildComparison(known, getRecordedProductsForAsset(known.id), null, null);
  return (
    <Suspense fallback={<CompareView options={options} activeAssetId={known.id} model={curated} />}>
      <LiveCompare options={options} assetId={known.id} />
    </Suspense>
  );
}
