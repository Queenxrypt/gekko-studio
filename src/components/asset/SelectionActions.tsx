"use client";

import { useState } from "react";
import {
  COMPARE_LIMIT_PER_ASSET,
  isSelected,
  type SelectionList,
} from "@/lib/selection/selection";
import { useSelection } from "@/lib/selection/useSelection";

const LISTS: readonly { list: SelectionList; name: string }[] = [
  { list: "compare", name: "Compare" },
  { list: "studio", name: "Studio" },
];

/**
 * Add/remove one product to/from Compare and Studio. Each button keeps the
 * same width whether selected or not, so card actions line up in both states.
 */
export function SelectionActions({
  productId,
  productLabel,
  assetName,
}: {
  productId: string;
  productLabel: string;
  /** Underlying asset name, used in the Compare limit message. */
  assetName?: string;
}) {
  const { selection, toggle, remove, addCompare } = useSelection();
  const [notice, setNotice] = useState<string | null>(null);

  function onClick(list: SelectionList, added: boolean) {
    setNotice(null);
    if (list !== "compare") return toggle(list, productId);
    if (added) return remove("compare", productId);
    if (addCompare(productId) === "limit-reached") {
      setNotice(
        `Compare holds up to ${COMPARE_LIMIT_PER_ASSET} ${assetName ?? "products of one asset"} products. Remove one in Compare to add this one.`,
      );
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {LISTS.map(({ list, name }) => {
        const added = isSelected(selection, list, productId);
        return (
          <button
            key={list}
            type="button"
            aria-pressed={added}
            aria-label={
              added
                ? `Remove ${productLabel} from ${name}`
                : `Add ${productLabel} to ${name}`
            }
            onClick={() => onClick(list, added)}
            className={`inline-flex min-w-[10.25rem] items-center justify-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
              added
                ? "border-ink bg-ink text-ivory hover:bg-cherry-deep hover:border-cherry-deep"
                : "border-ink bg-transparent text-ink hover:bg-butter"
            }`}
          >
            <span aria-hidden="true">{added ? "✓" : "+"}</span>
            {added ? `In ${name}` : `Add to ${name}`}
          </button>
        );
      })}
      <p role="status" className={notice ? "basis-full text-sm font-semibold text-cherry-deep" : "sr-only"}>
        {notice ?? ""}
      </p>
    </div>
  );
}
