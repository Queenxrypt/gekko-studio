"use client";

import Link from "next/link";
import { isSelected, type SelectionList } from "@/lib/selection/selection";
import { useSelection } from "@/lib/selection/useSelection";

const LISTS: readonly { list: SelectionList; name: string; href: string }[] = [
  { list: "compare", name: "Compare", href: "/compare" },
  { list: "studio", name: "Studio", href: "/studio" },
];

/** Add/remove one product to/from Compare and Studio. */
export function SelectionActions({
  productId,
  productLabel,
}: {
  productId: string;
  productLabel: string;
}) {
  const { selection, toggle } = useSelection();

  return (
    <div className="flex flex-wrap items-center gap-2">
      {LISTS.map(({ list, name, href }) => {
        const added = isSelected(selection, list, productId);
        return (
          <span key={list} className="inline-flex items-center gap-2">
            <button
              type="button"
              aria-pressed={added}
              aria-label={
                added
                  ? `Remove ${productLabel} from ${name}`
                  : `Add ${productLabel} to ${name}`
              }
              onClick={() => toggle(list, productId)}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                added
                  ? "border-ink bg-ink text-ivory hover:bg-cherry-deep hover:border-cherry-deep"
                  : "border-ink bg-transparent text-ink hover:bg-butter"
              }`}
            >
              <span aria-hidden="true">{added ? "✓" : "+"}</span>
              {added ? `In ${name}` : `Add to ${name}`}
            </button>
            {added ? (
              <Link
                href={href}
                className="text-xs font-semibold text-cherry underline underline-offset-2"
              >
                Open {name}
              </Link>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
