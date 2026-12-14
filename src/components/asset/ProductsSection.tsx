import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import type { AssetSummary } from "@/lib/catalogue/discover";
import { productLiveContext, type AssetLiveView } from "@/lib/catalogue/live-types";
import { ProductCard } from "./ProductCard";

/** Listed products for one asset. `live` is null while prices load; the rest of each product shows straight away. */
export function ProductsSection({ summary, live }: { summary: AssetSummary; live: AssetLiveView | null }) {
  const { asset, products, productCount, issuerCount } = summary;
  return (
    <section aria-labelledby="products-heading" className="mt-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="products-heading" className="font-display text-3xl font-bold tracking-tight">
            Choose a product
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-ink-muted">
            {productCount === 1 ? "One token tracks" : `${productCount} tokens from ${issuerCount} ${issuerCount === 1 ? "issuer" : "issuers"} track`} {asset.name} on
            Solana. {productCount === 1 ? "" : "They aren’t the same: each issuer sets its own terms."}
          </p>
        </div>
        <CoinGeckoAttribution context="Token prices:" className="sm:shrink-0 sm:text-right" />
      </div>
      <ProblemNotice live={live} />
      {asset.priceNote ? <p className="mt-4 rounded-2xl bg-butter px-5 py-3 text-sm font-semibold">{asset.priceNote}</p> : null}
      <ul className="mt-5 grid gap-5 xl:grid-cols-2">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} assetName={asset.name} live={productLiveContext(live, product.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Says something only when prices are old or missing. */
function ProblemNotice({ live }: { live: AssetLiveView | null }) {
  if (live?.state !== "stale" && live?.state !== "unavailable" && !(live?.state === "live" && live.marketFailure)) return null;
  return (
    <p role="status" className="mt-4 rounded-2xl bg-butter px-5 py-3 text-sm">
      {live.state === "stale" ? "Prices couldn’t be refreshed just now, so these are the last ones we received." : "Prices aren’t available right now. Please try again shortly."}
    </p>
  );
}
