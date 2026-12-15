"use client";

import Link from "next/link";
import { getListedProducts, getAssetName, getProductsByIds } from "@/lib/catalogue";
import { BUTTON, CARD, LINK, PANEL, SECTION_TITLE } from "./ui";

/**
 * The products in Studio (the shared `selection.studio` list that Discover
 * and Compare add to), plus a picker to add more from the catalogue.
 * Product, issuer and underlying asset are always shown as separate facts.
 */
export function StudioProducts({
  studioIds,
  onAdd,
  onRemove,
}: {
  studioIds: readonly string[];
  onAdd: (productId: string) => void;
  onRemove: (productId: string) => void;
}) {
  const products = getProductsByIds(studioIds);
  const available = getListedProducts().filter((p) => !studioIds.includes(p.id));

  return (
    <section aria-labelledby="studio-products-heading" className="mt-5">
      <h2 id="studio-products-heading" className={SECTION_TITLE}>
        Products in Studio <span className="text-ink-muted">({products.length})</span>
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Saved in this browser only. Each one is a tokenised product on Solana, not the underlying asset itself.
      </p>

      {products.length === 0 ? (
        <div className={`mt-4 ${PANEL}`}>
          <p className="font-display text-2xl font-bold">Your Studio is empty.</p>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted">
            Add tokenised products to start planning. Use “Add to Studio” on an asset’s page in{" "}
            <Link href="/discover" className={LINK}>Discover</Link> or in <Link href="/compare" className={LINK}>Compare</Link>,
            or add them from the list below.
          </p>
        </div>
      ) : (
        <ul className={`mt-4 divide-y divide-line overflow-hidden ${CARD}`}>
          {products.map((p) => {
            const assetName = getAssetName(p.assetId) ?? "Unknown asset";
            return (
              <li key={p.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold leading-tight">
                    {p.symbol} <span className="font-sans text-sm font-normal text-ink-muted">issued by {p.issuer}</span>
                  </p>
                  <p className="mt-0.5 text-sm">
                    Tracks <strong className="font-semibold">{assetName}</strong> · Solana
                  </p>
                  <p className="mt-1 font-mono text-xs break-all text-ink-muted">
                    <span className="sr-only">Solana mint: </span>
                    {p.mint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(p.id)}
                  className={BUTTON}
                  aria-label={`Remove ${p.issuer} ${p.symbol} from Studio`}
                >
                  Remove from Studio
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {available.length > 0 ? (
        <details className="group mt-3" open={products.length === 0}>
          <summary className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-brand underline-offset-2 hover:underline">
            <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">▸</span>
            Add products ({available.length} available)
          </summary>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {available.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3">
                <span className="min-w-0 text-sm">
                  <strong className="font-semibold">{p.symbol}</strong>{" "}
                  <span className="text-ink-muted">· {p.issuer} · {getAssetName(p.assetId) ?? "Unknown asset"}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onAdd(p.id)}
                  className={BUTTON}
                  aria-label={`Add ${p.issuer} ${p.symbol} to Studio`}
                >
                  + Add
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
