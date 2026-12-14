import Link from "next/link";
import type { TokenisedProduct, UnderlyingAsset } from "@/lib/catalogue/types";

/**
 * Catalogue products, one underlying asset at a time: pick the asset, then
 * one of its products. What buying involves is answered after a product is
 * picked, so nothing here suggests that it can or cannot be bought.
 */
export function ProductPicker({
  assets,
  products,
  activeId,
  activeAssetId,
}: {
  assets: readonly UnderlyingAsset[];
  products: readonly TokenisedProduct[];
  activeId: string | null;
  /** Asset whose products are shown: the selected product's asset, or the asset picked on its own. */
  activeAssetId: string | null;
}) {
  const withProducts = assets.filter((a) => products.some((p) => p.assetId === a.id));
  const active = withProducts.find((a) => a.id === activeAssetId) ?? null;
  return (
    <section aria-labelledby="trade-pick-heading" className="mt-10">
      <h2 id="trade-pick-heading" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
        Choose a product
      </h2>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
        Pick an asset, then one of the tokens that track it. Each issuer sets its own terms.
      </p>
      <nav aria-label="Underlying assets" className="mt-5">
        <ul className="flex flex-wrap gap-2">
          {withProducts.map((asset) => {
            const current = asset.id === active?.id;
            const count = products.filter((p) => p.assetId === asset.id).length;
            return (
              <li key={asset.id}>
                <Link
                  href={`/trade?asset=${asset.id}`}
                  aria-current={current ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-semibold ${
                    current ? "border-cherry bg-cherry text-ivory" : "border-ink/15 bg-stone text-ink hover:border-ink"
                  }`}
                >
                  {asset.name}
                  <span className={`rounded-full px-1.5 text-xs ${current ? "bg-ivory/20" : "bg-ink/5"}`}>
                    {count}
                    <span className="sr-only"> {count === 1 ? "product" : "products"}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {active ? (
        <div className="mt-6">
          <h3 className="text-xs font-bold tracking-[0.2em] text-cherry uppercase">
            Tracks {active.name} <span className="font-semibold text-ink-muted normal-case tracking-normal">· {active.identity}</span>
          </h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {products
              .filter((p) => p.assetId === active.id)
              .map((p) => {
                const selected = p.id === activeId;
                return (
                  <li key={p.id}>
                    <Link
                      href={`/trade?product=${p.id}`}
                      aria-current={selected ? "page" : undefined}
                      className={`flex h-full flex-col rounded-2xl border-2 px-4 py-3 ${
                        selected ? "border-ink bg-ink text-ivory" : "border-line bg-stone hover:border-ink"
                      }`}
                    >
                      <span className="font-display text-xl font-extrabold">{p.symbol}</span>
                      <span className={`text-sm ${selected ? "text-ivory/85" : "text-ink-muted"}`}>by {p.issuer}</span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ) : null}
      {activeId === null ? (
        <p className="mt-5 rounded-2xl bg-butter px-5 py-4 text-sm font-semibold">
          {active
            ? "Pick a product to see who can buy it and a live price."
            : "Pick an asset to see its products."}
        </p>
      ) : null}
    </section>
  );
}
