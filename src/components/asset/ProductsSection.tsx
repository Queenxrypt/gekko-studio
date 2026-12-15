import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import type { AssetSummary } from "@/lib/catalogue/discover";
import { productLiveContext, type AssetLiveView } from "@/lib/catalogue/live-types";
import { ProductCard } from "./ProductCard";

/** Listed products for one asset. `live` is null while prices load; the rest of each product shows straight away. */
export function ProductsSection({ summary, live }: { summary: AssetSummary; live: AssetLiveView | null }) {
  const { asset, products, productCount, issuerCount } = summary;
  return (
    <section aria-labelledby="products-heading" className="mt-8 sm:mt-14">
      <div className="flex flex-col gap-1 sm:flex-row sm:gap-2 sm:items-end sm:justify-between">
        <div>
          <h2 id="products-heading" className="font-display text-[1.75rem] leading-tight font-extrabold tracking-[-0.03em] sm:text-4xl">
            Tokenised products
          </h2>
          <p className="mt-1.5 max-w-[60ch] text-sm text-ink-muted">
            {productCount === 1
              ? "One token, on its issuer’s terms."
              : `${productCount} tokens from ${issuerCount} ${issuerCount === 1 ? "issuer" : "issuers"}, each with its own terms.`}
          </p>
        </div>
        <CoinGeckoAttribution context="Token prices:" className="sm:shrink-0 sm:text-right" />
      </div>
      <ProblemNotice live={live} />
      {/* Asset-specific pricing context (only Gold has one): an explanatory note beside the prices, not a warning. */}
      {asset.priceNote ? <p className="mt-3 max-w-[70ch] border-l-2 border-ink/20 pl-3 text-sm leading-snug text-ink-muted">{asset.priceNote}</p> : null}
      <ul className={`mt-3 grid gap-5 sm:mt-5 lg:grid-cols-2 ${productCount > 2 ? "xl:grid-cols-3" : ""}`}>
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
