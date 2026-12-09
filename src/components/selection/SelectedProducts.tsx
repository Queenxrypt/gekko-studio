"use client";

import Link from "next/link";
import { getAssetName, getProductsByIds } from "@/lib/catalogue";
import type { SelectionList } from "@/lib/selection/selection";
import { useSelection } from "@/lib/selection/useSelection";

/**
 * Lists the products added to Compare or Studio from Discover. Identity only:
 * no comparison, allocation or market figures until those features are built.
 */
export function SelectedProducts({
  list,
  sectionName,
}: {
  list: SelectionList;
  sectionName: string;
}) {
  const { selection, remove } = useSelection();
  const products = getProductsByIds(selection[list]);

  return (
    <section aria-labelledby={`${list}-selected-heading`} className="mt-10">
      <h2
        id={`${list}-selected-heading`}
        className="font-display text-2xl font-bold tracking-tight"
      >
        Added to {sectionName}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Saved in this browser only.
      </p>

      {products.length === 0 ? (
        <p className="mt-4 rounded-2xl border-2 border-dashed border-ink/20 bg-stone px-5 py-6 text-sm">
          Nothing added yet.{" "}
          <Link
            href="/discover"
            className="font-semibold text-cherry underline underline-offset-2"
          >
            Browse Discover
          </Link>{" "}
          and add products from an asset’s detail page.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-stone">
          {products.map((product) => (
            <li
              key={product.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
            >
              <div>
                <p className="font-semibold">
                  {product.symbol}{" "}
                  <span className="font-normal text-ink-muted">
                    · {product.issuer} · {getAssetName(product.assetId)} · Solana
                  </span>
                </p>
                <p className="font-mono text-xs break-all text-ink-muted">
                  {product.mint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remove(list, product.id)}
                className="rounded-full border-2 border-ink px-3 py-1 text-xs font-semibold hover:bg-butter"
                aria-label={`Remove ${product.issuer} ${product.symbol} from ${sectionName}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
