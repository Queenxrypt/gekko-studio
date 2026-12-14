import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import type { AssetSummary } from "@/lib/catalogue/discover";
import {
  describeFailure,
  productLiveContext,
  type AssetLiveView,
} from "@/lib/catalogue/live-types";
import { formatUtc } from "@/lib/format";
import { ProductCard } from "./ProductCard";

/**
 * Tokenised products for one asset. `live` is null while live data loads
 * (Suspense fallback); every state still renders the curated research data.
 */
export function ProductsSection({
  summary,
  live,
}: {
  summary: AssetSummary;
  live: AssetLiveView | null;
}) {
  const { asset, products, productCount, issuerCount } = summary;
  const issuers = [...new Set(products.map((p) => p.issuer))];

  return (
    <section aria-labelledby="products-heading" className="mt-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="products-heading" className="font-display text-3xl font-bold tracking-tight">
            Tokenised products on Solana
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {productCount > 0
              ? `${productCount} ${productCount === 1 ? "product" : "products"} from ${issuerCount} ${issuerCount === 1 ? "issuer" : "issuers"} in the curated research mapping.`
              : "None mapped yet."}
          </p>
        </div>
        {productCount > 0 ? (
          <CoinGeckoAttribution
            context={attributionContext(live, products)}
            className="sm:max-w-xs sm:text-right"
          />
        ) : null}
      </div>

      {productCount > 0 ? (
        <>
          <LiveStateBanner live={live} />
          {asset.priceNote ? (
            <p className="mt-3 rounded-2xl bg-butter px-5 py-3 text-sm font-semibold">{asset.priceNote}</p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">Issuers:</span>
            {issuers.map((issuer) => (
              <span key={issuer} className="rounded-full border border-ink/20 bg-stone px-3 py-1">
                {issuer}
              </span>
            ))}
          </div>
          <ul className="mt-5 grid gap-5 xl:grid-cols-2">
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  assetName={asset.name}
                  live={productLiveContext(live, product.id)}
                />
              </li>
            ))}
          </ul>
          {live && (live.state === "live" || live.state === "stale") && live.unmappedSolanaTokens.length > 0 ? (
            <p className="mt-6 rounded-2xl border border-line bg-stone px-5 py-4 text-sm leading-relaxed">
              <strong>Not in the curated mapping:</strong> CoinGecko also lists{" "}
              {live.unmappedSolanaTokens.map((t) => t.tokenName).join(", ")} on Solana for{" "}
              {asset.name}. These are not shown as products until reviewed.
            </p>
          ) : null}
          <p className="mt-6 rounded-2xl bg-butter px-5 py-4 text-sm leading-relaxed">
            <strong>These are research candidates, not purchase options.</strong>{" "}
            A CoinGecko listing or market price does not mean a product can be
            bought here. Purchases are only possible after every purchase check
            passes, and none has run yet.
          </p>
        </>
      ) : (
        <div className="mt-5 rounded-[var(--radius-card)] border-2 border-dashed border-ink/20 bg-stone px-6 py-10">
          <p className="font-display text-xl font-bold">
            No Solana products mapped for {asset.name} yet.
          </p>
          <p className="mt-2 max-w-prose text-sm text-ink-muted">
            Gekko Studio only lists a tokenised product after its Solana mint
            has been recorded from a sourced mapping. Live CoinGecko data is not
            enabled for {asset.name} yet.
          </p>
        </div>
      )}
    </section>
  );
}

function attributionContext(live: AssetLiveView | null, products: AssetSummary["products"]): string {
  if (live && (live.state === "live" || live.state === "stale")) {
    return `Product identity checked against CoinGecko RWA data, fetched ${formatUtc(live.fetchedAt)}.`;
  }
  const dates = [...new Set(products.map((p) => p.mapping.recordedOn))].sort().join(" and ");
  return `Products identified from CoinGecko RWA data in research recorded on ${dates}; not live.`;
}

/** One clear line on where the data on this page comes from right now. */
function LiveStateBanner({ live }: { live: AssetLiveView | null }) {
  let tone = "border-line bg-stone";
  let title: string;
  let body: string;

  if (live === null) {
    title = "Loading live CoinGecko data…";
    body = "Showing the curated research mapping until it arrives.";
  } else if (live.state === "live") {
    const matched = Object.values(live.products).filter((p) => p.check.status === "matched").length;
    const total = Object.keys(live.products).length;
    tone = "border-ink bg-ivory";
    title = `Live CoinGecko data · ${matched} of ${total} products matched by exact Solana mint`;
    body =
      live.marketFailure !== null
        ? `Identity checked ${formatUtc(live.fetchedAt)}. Market data unavailable: ${describeFailure(live.marketFailure)}`
        : `Checked ${formatUtc(live.fetchedAt)}. Mints, issuers and terms below are still not verified onchain or with issuers.`;
  } else if (live.state === "stale") {
    tone = "border-cherry bg-butter";
    title = "Stale CoinGecko data";
    body = `Showing the last successful result from ${formatUtc(live.fetchedAt)}. The latest refresh failed. ${describeFailure(live.reason)}`;
  } else if (live.state === "unavailable") {
    tone = "border-cherry bg-butter";
    title = "Live CoinGecko data unavailable";
    body = `${describeFailure(live.reason)} Showing curated research data only.`;
  } else {
    title = "Curated research data only";
    body = "Live CoinGecko data is not enabled for this asset yet.";
  }

  return (
    <div role="status" className={`mt-5 rounded-2xl border-2 px-5 py-4 ${tone}`}>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-ink-muted">{body}</p>
    </div>
  );
}
