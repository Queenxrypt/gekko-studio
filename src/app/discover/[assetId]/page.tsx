import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import { LiveProductsSection } from "@/components/asset/LiveProductsSection";
import { ProductsSection } from "@/components/asset/ProductsSection";
import { AssetGraphic } from "@/components/discover/AssetGraphic";
import { getAssetTheme, getGraphicKind } from "@/components/discover/assetTheme";
import { PriceTag } from "@/components/discover/PriceTag";
import { PageFrame } from "@/components/shell/PageFrame";
import { getAssetSummaries, getAssetSummary } from "@/lib/catalogue";
import { getAssetPrices } from "@/lib/catalogue/live.server";
import { CATEGORY_LABELS } from "@/lib/catalogue/types";

export function generateStaticParams() {
  return getAssetSummaries().map((s) => ({ assetId: s.asset.id }));
}

export async function generateMetadata(
  props: PageProps<"/discover/[assetId]">,
): Promise<Metadata> {
  const { assetId } = await props.params;
  const summary = getAssetSummary(assetId);
  if (!summary) return { title: "Page not found | Gekko Studio" };
  return { title: `${summary.asset.name} | Discover | Gekko Studio` };
}

export default async function AssetDetailPage(
  props: PageProps<"/discover/[assetId]">,
) {
  const { assetId } = await props.params;
  const summary = getAssetSummary(assetId);
  if (!summary) notFound();

  const { asset } = summary;
  const theme = getAssetTheme(asset.id);

  return (
    <PageFrame>
      <Link
        href="/discover"
        className="inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-cherry"
      >
        <span aria-hidden="true">←</span> Discover
      </Link>

      {/* Header: the underlying asset */}
      <header
        className={`relative isolate mt-4 overflow-hidden rounded-[2.25rem] px-6 py-8 sm:px-10 sm:py-10 ${theme.panel} ${theme.ink}`}
      >
        <AssetGraphic
          kind={getGraphicKind(asset.category)}
          accentClass={theme.accent}
          className="absolute -right-4 -bottom-4 -z-10 size-48 sm:size-64"
        />
        <p
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 right-6 -z-10 hidden font-display text-[7rem] leading-none font-extrabold tracking-[-0.06em] opacity-15 sm:block sm:text-[11rem]"
        >
          {asset.ticker}
        </p>
        <span
          className={`inline-block rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase ${theme.chip}`}
        >
          {CATEGORY_LABELS[asset.category]}
        </span>
        <h1 className="mt-4 font-display text-5xl font-extrabold tracking-[-0.045em] sm:text-7xl">
          {asset.name}
        </h1>
        <p className="mt-2 text-lg">
          {asset.identity} · {asset.ticker} ({asset.tickerContext})
        </p>
        <p className="mt-1 max-w-[48ch]">{asset.description}</p>
      </header>

      <section aria-label="Price" className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <Suspense fallback={<PriceTag price={null} loading large />}>
          <LivePrice assetId={asset.id} />
        </Suspense>
        <div className="max-w-[46ch] space-y-1 text-sm leading-relaxed text-ink-muted">
          <p>
            This is the combined price of tokens that track {asset.name}, on every network. It can differ from{" "}
            {asset.category === "commodities" ? "the metal’s own price" : "the price on the stock exchange"}.
          </p>
          <CoinGeckoAttribution />
        </div>
      </section>

      {asset.coingecko ? (
        <Suspense fallback={<ProductsSection summary={summary} live={null} />}>
          <LiveProductsSection summary={summary} />
        </Suspense>
      ) : (
        <ProductsSection summary={summary} live={{ state: "not-integrated" }} />
      )}

      <aside className="mt-10 rounded-[var(--radius-card)] bg-blush/60 p-6 text-sm leading-relaxed sm:p-7">
        <h2 className="font-display text-xl font-bold">A token isn’t the asset itself</h2>
        <p className="mt-2 max-w-[70ch]">
          {asset.identity} trades in its usual markets. The products above are separate tokens that track it, made by separate issuers. What you
          get, and whether you may buy, depends on the issuer’s terms. Being listed here isn’t a recommendation or a sign that you can buy.
        </p>
      </aside>
    </PageFrame>
  );
}

async function LivePrice({ assetId }: { assetId: string }) {
  return <PriceTag price={(await getAssetPrices())[assetId] ?? null} large />;
}
