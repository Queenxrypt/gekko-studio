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
      <Link href="/discover" className="-my-0.5 inline-flex items-center gap-1 py-0.5 text-sm font-semibold text-ink hover:text-brand-hover">
        <span aria-hidden="true">←</span> Discover
      </Link>
      <header className="relative mt-4 overflow-hidden rounded-[2.25rem] bg-stone px-6 py-6 sm:px-10 sm:py-7">
        <div aria-hidden="true" className="absolute -top-16 -right-16 size-28 rounded-full bg-lavender sm:-top-14 sm:-right-14 sm:size-44" />
        <div aria-hidden="true" className="absolute -right-4 -bottom-14 size-20 rounded-full bg-butter sm:-bottom-16 sm:size-32" />
        <div className="relative">
          <h1 className="font-display text-5xl font-extrabold tracking-[-0.045em] sm:text-7xl">{section.name}</h1>
          <p className="mt-3 max-w-[48ch] text-lg">{section.purpose}</p>
          <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
            Different issuers can offer a token for the same asset, each on its own terms. See what you would hold, who
            can buy, what the issuer controls and what each token costs. Nothing is ranked or scored.
          </p>
          <div className="mt-3">
            <KeyTerms />
          </div>
        </div>
      </header>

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
