import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KeyTerms } from "@/components/education/KeyTerms";
import { PageFrame } from "@/components/shell/PageFrame";
import { BuyingNotice } from "@/components/trade/BuyingNotice";
import { LiveTrade } from "@/components/trade/LiveTrade";
import { ProductPicker } from "@/components/trade/ProductPicker";
import { getListedProducts, getProductsByIds, getUnderlyingAssets } from "@/lib/catalogue";
import { getSection } from "@/lib/sections";

export const metadata: Metadata = { title: "Trade | Gekko Studio" };

export default function TradePage(props: PageProps<"/trade">) {
  const section = getSection("trade");
  return (
    <PageFrame>
      <Link href="/discover" className="-my-0.5 inline-flex items-center gap-1 py-0.5 text-sm font-semibold text-ink hover:text-brand-hover">
        <span aria-hidden="true">←</span> Discover
      </Link>
      <header className="relative mt-4 overflow-hidden rounded-[2.25rem] bg-stone px-6 py-6 sm:px-10 sm:py-7">
        <div aria-hidden="true" className="absolute -top-16 -right-16 size-28 rounded-full bg-lavender sm:-top-14 sm:-right-14 sm:size-44" />
        <div aria-hidden="true" className="absolute -right-4 -bottom-14 size-20 rounded-full bg-butter sm:-right-6 sm:-bottom-[4.5rem] sm:size-32" />
        <div className="relative">
          <h1 className="font-display text-5xl font-extrabold tracking-[-0.045em] sm:text-7xl">{section.name}</h1>
          <p className="mt-3 max-w-[48ch] text-lg">{section.purpose}</p>
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
            Each product is a separate swap between your own wallet and the market. Gekko Studio never holds your money
            or tokens. Nothing here is a recommendation.
          </p>
          <div className="mt-3">
            <KeyTerms />
          </div>
        </div>
      </header>

      <Suspense
        fallback={
          <>
            <BuyingNotice tone="quiet" productIds={getListedProducts().map((p) => p.id)} className="mt-4" />
            <ProductPicker assets={getUnderlyingAssets()} products={getListedProducts()} activeId={null} activeAssetId={null} />
          </>
        }
      >
        <TradeForProduct searchParams={props.searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function TradeForProduct({ searchParams }: { searchParams: PageProps<"/trade">["searchParams"] }) {
  const { product: requested, asset: requestedAsset } = await searchParams;
  const productId = typeof requested === "string" ? requested : null;
  // A direct link still opens a recorded product that is no longer listed, with its own explanation.
  const product = productId ? (getProductsByIds([productId])[0] ?? null) : null;
  const asset = product ? (getUnderlyingAssets().find((a) => a.id === product.assetId) ?? null) : null;

  return (
    <>
      {/* First thing under the header, so nobody has to reach the form to learn whether buying is open. */}
      <BuyingNotice tone="quiet" productIds={product ? [product.id] : getListedProducts().map((p) => p.id)} className="mt-4" />
      <ProductPicker
        assets={getUnderlyingAssets()}
        products={getListedProducts()}
        activeId={product?.id ?? null}
        activeAssetId={product?.assetId ?? (typeof requestedAsset === "string" ? requestedAsset : null)}
      />
      {productId && !product ? (
        <p role="status" className="mt-6 rounded-2xl bg-butter px-5 py-4 text-sm font-semibold">
          We don’t have that product. Choose one above.
        </p>
      ) : null}
      {product && asset ? (
        <Suspense
          key={product.id}
          fallback={
            <p role="status" className="mt-8 text-sm font-semibold text-ink-muted">
              Loading {product.symbol}…
            </p>
          }
        >
          <LiveTrade product={product} asset={asset} />
        </Suspense>
      ) : null}
    </>
  );
}
