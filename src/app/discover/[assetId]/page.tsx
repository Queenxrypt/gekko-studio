import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LiveProductsSection } from "@/components/asset/LiveProductsSection";
import { ProductsSection } from "@/components/asset/ProductsSection";
import { AssetGraphic } from "@/components/discover/AssetGraphic";
import { getAssetTheme, getGraphicKind } from "@/components/discover/assetTheme";
import { PageFrame } from "@/components/shell/PageFrame";
import { getAssetSummaries, getAssetSummary } from "@/lib/catalogue";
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

  const { asset, productCount } = summary;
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
      </header>

      {/* Underlying vs tokenised: two different things */}
      <section aria-labelledby="distinction-heading" className="mt-10">
        <h2
          id="distinction-heading"
          className="font-display text-3xl font-bold tracking-tight"
        >
          Two different things
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-[1fr_1.15fr]">
          <div className="rounded-[var(--radius-card)] border-2 border-ink bg-ivory p-6">
            <p className="text-xs font-bold tracking-[0.2em] text-ink-muted uppercase">
              Underlying asset
            </p>
            <p className="mt-2 font-display text-2xl font-bold">{asset.identity}</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="font-semibold">Ticker</dt>
                <dd className="text-ink-muted">
                  {asset.ticker} ({asset.tickerContext})
                </dd>
              </div>
              <div>
                <dt className="font-semibold">Category</dt>
                <dd className="text-ink-muted">{CATEGORY_LABELS[asset.category]}</dd>
              </div>
              <div>
                <dt className="font-semibold">Reference price</dt>
                <dd className="text-ink-muted">
                  Not shown. Gekko Studio has no separate reference-price
                  source yet, and a tokenised product’s price is not this
                  asset’s price.
                </dd>
              </div>
            </dl>
          </div>
          <div className="rounded-[var(--radius-card)] bg-blush p-6">
            <p className="text-xs font-bold tracking-[0.2em] text-ink uppercase">
              Tokenised products
            </p>
            <p className="mt-2 font-display text-2xl font-bold">
              Tokens on Solana, created by separate issuers
            </p>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed">
              <li>Each product has its own issuer and its own Solana mint address.</li>
              <li>
                Its market price comes from its own markets and can differ from
                the underlying asset’s price.
              </li>
              <li>
                What a holder is entitled to, and who may buy it, depends on
                the issuer’s terms.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Products on Solana: curated data first, live CoinGecko data streams in */}
      {productCount > 0 && asset.coingecko ? (
        <Suspense fallback={<ProductsSection summary={summary} live={null} />}>
          <LiveProductsSection summary={summary} />
        </Suspense>
      ) : (
        <ProductsSection summary={summary} live={{ state: "not-integrated" }} />
      )}
    </PageFrame>
  );
}
