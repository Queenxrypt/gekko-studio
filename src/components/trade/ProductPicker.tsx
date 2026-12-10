import Link from "next/link";
import type { TokenisedProduct, UnderlyingAsset } from "@/lib/catalogue/types";
import { PURCHASE_POLICY } from "@/lib/trade/gate";

/**
 * Every catalogue product, grouped by underlying asset. All stay visible and
 * all carry their blocked status: being listed here does not make a product
 * purchasable.
 */
export function ProductPicker({
  assets,
  products,
  activeId,
}: {
  assets: readonly UnderlyingAsset[];
  products: readonly TokenisedProduct[];
  activeId: string | null;
}) {
  const withProducts = assets.filter((a) => products.some((p) => p.assetId === a.id));
  const without = assets.filter((a) => !products.some((p) => p.assetId === a.id));
  return (
    <section aria-labelledby="trade-pick-heading" className="mt-10">
      <h2 id="trade-pick-heading" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
        Choose a tokenised product
      </h2>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
        Each product is a separate token from a separate issuer, even when it tracks the same underlying asset.
      </p>
      {withProducts.map((asset) => (
        <div key={asset.id} className="mt-5">
          <h3 className="text-xs font-bold tracking-[0.2em] text-cherry uppercase">
            Tracks {asset.name} <span className="font-semibold text-ink-muted normal-case tracking-normal">· {asset.identity}</span>
          </h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {products
              .filter((p) => p.assetId === asset.id)
              .map((p) => {
                const active = p.id === activeId;
                // Without verified eligibility (G4) a purchase can never pass; the other checks run on selection.
                const blocked = !PURCHASE_POLICY.eligibilityVerifiedFor.includes(p.id);
                return (
                  <li key={p.id}>
                    <Link
                      href={`/trade?product=${p.id}`}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-full flex-col rounded-2xl border-2 px-4 py-3 ${
                        active ? "border-ink bg-ink text-ivory" : "border-line bg-stone hover:border-ink"
                      }`}
                    >
                      <span className="font-display text-xl font-extrabold">{p.symbol}</span>
                      <span className={`text-sm ${active ? "text-ivory/85" : "text-ink-muted"}`}>Issuer: {p.issuer}</span>
                      <span className={`mt-2 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${active ? "bg-cherry text-ivory" : "bg-blush/70 text-ink"}`}>
                        <span aria-hidden="true">■</span> {blocked ? "Purchase blocked" : "Checks run when selected"}
                      </span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
      {without.length > 0 ? (
        <p className="mt-4 text-sm text-ink-muted">
          No Solana product is mapped yet for {without.map((a) => a.name).join(", ")}, so there is nothing to quote.
        </p>
      ) : null}
      {activeId === null ? (
        <p className="mt-5 rounded-2xl bg-butter px-5 py-4 text-sm font-semibold">
          Pick a product to see its details, purchase checks and a live price quote.
        </p>
      ) : null}
    </section>
  );
}
