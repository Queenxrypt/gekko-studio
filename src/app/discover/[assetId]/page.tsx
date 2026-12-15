import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import { LiveProductsSection } from "@/components/asset/LiveProductsSection";
import { ProductsSection } from "@/components/asset/ProductsSection";
import { AssetGraphic } from "@/components/discover/AssetGraphic";
import { getGraphicKind } from "@/components/discover/assetTheme";
import { PriceTag } from "@/components/discover/PriceTag";
import { PageFrame } from "@/components/shell/PageFrame";
import { BuyingNotice } from "@/components/trade/BuyingNotice";
import { getAssetSummaries, getAssetSummary } from "@/lib/catalogue";
import { getAssetPrices } from "@/lib/catalogue/live.server";
import { CATEGORY_SINGULAR, type UnderlyingAsset } from "@/lib/catalogue/types";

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

  return (
    <PageFrame>
      <Link
        href="/discover"
        className="-my-0.5 inline-flex items-center gap-1 py-0.5 text-sm font-semibold text-ink hover:text-brand-hover"
      >
        <span aria-hidden="true">←</span> Discover
      </Link>

      {/* Header: the underlying asset. Editorial, directly on the ivory page, like the Discover hero. */}
      <header className="mt-4 grid items-end gap-x-10 sm:mt-6 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <span className="inline-block rounded-full bg-lavender px-3 py-1 text-[0.7rem] font-bold tracking-wide text-ink uppercase">
            {CATEGORY_SINGULAR[asset.category]}
          </span>
          <h1 className="mt-3 font-display text-5xl leading-[0.95] font-extrabold tracking-[-0.045em] text-ink sm:text-6xl lg:text-7xl">
            {asset.name}
          </h1>
          <p className="mt-4 leading-snug text-ink sm:text-lg">
            {asset.identity} · {asset.ticker} ({asset.tickerContext})
          </p>
          <p className="mt-1 max-w-[60ch] text-sm leading-snug text-ink-muted sm:text-base">{asset.description}</p>
        </div>
        {/* Decorative: the asset's card artwork in the brand green, with its ticker. Hidden on phones to keep products close. */}
        <div aria-hidden="true" className="relative hidden size-36 sm:block lg:size-48">
          <AssetGraphic kind={getGraphicKind(asset.category)} accentClass="fill-brand" className="absolute inset-0 size-full" />
          <p className="absolute top-0 left-0 font-display text-3xl leading-none font-extrabold tracking-[-0.05em] text-ink lg:text-4xl">
            {asset.ticker}
          </p>
        </div>
      </header>

      <section aria-label="Price" className="mt-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-1 border-t border-line pt-4 sm:mt-8 sm:pt-6">
        <Suspense fallback={<PriceTag price={null} loading large />}>
          <LivePrice assetId={asset.id} />
        </Suspense>
        <CoinGeckoAttribution context={`Indicative price across tracked tokenised ${asset.name} products and networks.`} />
      </section>

      <AssetVersusToken asset={asset} />

      <BuyingNotice tone="quiet" productIds={summary.products.map((p) => p.id)} className="mt-3 sm:mt-8" />

      {asset.coingecko ? (
        <Suspense fallback={<ProductsSection summary={summary} live={null} />}>
          <LiveProductsSection summary={summary} />
        </Suspense>
      ) : (
        <ProductsSection summary={summary} live={{ state: "not-integrated" }} />
      )}
    </PageFrame>
  );
}

async function LivePrice({ assetId }: { assetId: string }) {
  return <PriceTag price={(await getAssetPrices())[assetId] ?? null} large />;
}

const THING = { stocks: "share", etfs: "fund share", commodities: "metal" } as const;

/** What the asset is and what a token of it is. Two short panels, side by side at every width, so products stay close. */
function AssetVersusToken({ asset }: { asset: UnderlyingAsset }) {
  const thing = THING[asset.category];
  return (
    <section aria-labelledby="versus-heading" className="mt-7 sm:mt-12">
      <h2 id="versus-heading" className="font-display text-[1.75rem] leading-tight font-extrabold tracking-[-0.03em] sm:text-4xl">
        Underlying asset vs tokenised product
      </h2>
      <div className="mt-4 grid grid-cols-2 gap-2 text-sm leading-snug sm:mt-6 sm:gap-5 sm:leading-relaxed">
        <div className="rounded-3xl border-2 border-ink p-3.5 sm:p-6">
          <h3 className="text-xs font-semibold text-ink-muted sm:text-sm">Underlying asset</h3>
          <p className="mt-1 font-display text-base leading-tight font-bold sm:text-xl">{asset.name}</p>
          <p className="mt-1.5">
            The {thing} itself{asset.category === "commodities" ? "" : `, traded on ${asset.tickerContext}`}. Gekko doesn’t offer it.
          </p>
        </div>
        <div className="rounded-3xl bg-lavender p-3.5 sm:p-6">
          <h3 className="text-xs font-semibold sm:text-sm">Tokenised product</h3>
          <p className="mt-1 font-display text-base leading-tight font-bold sm:text-xl">A token that tracks it</p>
          <p className="mt-1.5">Not the {thing} itself. Its issuer sets the terms, and its price can differ.</p>
        </div>
      </div>
    </section>
  );
}
