import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageFrame } from "@/components/shell/PageFrame";
import { LiveTrade } from "@/components/trade/LiveTrade";
import { ProductPicker } from "@/components/trade/ProductPicker";
import { getAllProducts, getUnderlyingAssets } from "@/lib/catalogue";
import { getSection } from "@/lib/sections";

export const metadata: Metadata = { title: "Trade | Gekko Studio" };

export default function TradePage(props: PageProps<"/trade">) {
  const section = getSection("trade");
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
          <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
            A swap exchanges one token for another in a single Solana transaction, one product at a time. Here you can
            see a live price quote for a product. Buying is a separate step that stays locked until every purchase
            check passes, including the issuer’s terms and whether you are allowed to buy. Nothing here is a
            recommendation.
          </p>
        </div>
      </header>

      <Suspense fallback={<ProductPicker assets={getUnderlyingAssets()} products={getAllProducts()} activeId={null} activeAssetId={null} />}>
        <TradeForProduct searchParams={props.searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function TradeForProduct({ searchParams }: { searchParams: PageProps<"/trade">["searchParams"] }) {
  const { product: requested, asset: requestedAsset } = await searchParams;
  const productId = typeof requested === "string" ? requested : null;
  const products = getAllProducts();
  const product = productId ? (products.find((p) => p.id === productId) ?? null) : null;
  const asset = product ? (getUnderlyingAssets().find((a) => a.id === product.assetId) ?? null) : null;

  return (
    <>
      <ProductPicker
        assets={getUnderlyingAssets()}
        products={products}
        activeId={product?.id ?? null}
        activeAssetId={product?.assetId ?? (typeof requestedAsset === "string" ? requestedAsset : null)}
      />
      {productId && !product ? (
        <p role="status" className="mt-6 rounded-2xl bg-butter px-5 py-4 text-sm font-semibold">
          That product is not in the Gekko Studio catalogue. Choose one above.
        </p>
      ) : null}
      {product && asset ? (
        <Suspense
          key={product.id}
          fallback={
            <p role="status" className="mt-8 text-sm font-semibold text-ink-muted">
              Reading {product.symbol} from CoinGecko and the Solana network…
            </p>
          }
        >
          <LiveTrade product={product} asset={asset} />
        </Suspense>
      ) : null}
    </>
  );
}
