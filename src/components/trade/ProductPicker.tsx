import Link from "next/link";
import type { TokenisedProduct, UnderlyingAsset } from "@/lib/catalogue/types";
import { PURCHASE_POLICY } from "@/lib/trade/gate";

/**
 * Catalogue products, one underlying asset at a time: pick the asset, then
 * one of its products. Every product carries its blocked status: being listed
 * here does not make a product purchasable.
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
        Choose a tokenised product
      </h2>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
        Each product is a separate token from a separate issuer, even when it tracks the same underlying asset. Pick the
        underlying asset first.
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
                // Without verified eligibility (G4) a purchase can never pass; the other checks run on selection.
                const blocked = !PURCHASE_POLICY.eligibilityVerifiedFor.includes(p.id);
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
                      <span className={`text-sm ${selected ? "text-ivory/85" : "text-ink-muted"}`}>Issuer: {p.issuer}</span>
                      <span className={`mt-2 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${selected ? "bg-cherry text-ivory" : "bg-blush/70 text-ink"}`}>
                        <span aria-hidden="true">■</span> {blocked ? "Purchase blocked" : "Checks run when selected"}
                      </span>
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
            ? "Pick a product to see its details, purchase checks and a live price quote."
            : "Pick an underlying asset, then one of its products, to see its details, purchase checks and a live price quote."}
        </p>
      ) : null}
    </section>
  );
}
