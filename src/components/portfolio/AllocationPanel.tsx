"use client";

import { useState } from "react";
import { CARD, SECTION_TITLE, Segmented, ShareBar } from "@/components/studio/ui";
import type { AllocationDimension, Portfolio } from "@/lib/portfolio/model";
import { formatBp, formatCents } from "@/lib/studio/units";

const DIMENSIONS = [
  { id: "asset", label: "Underlying asset" },
  { id: "issuer", label: "Issuer" },
  { id: "category", label: "Category" },
] as const satisfies readonly { id: AllocationDimension; label: string }[];

/** Shares of the valued holdings, by exact catalogue identity only. Not a target or a recommendation. */
export function AllocationPanel({ portfolio }: { portfolio: Portfolio }) {
  const [dimension, setDimension] = useState<AllocationDimension>("asset");
  const { basis, groups } = portfolio.allocation;
  const rows = groups[dimension];
  const intro =
    rows.length === 0
      ? "Nothing here has a value yet, so there is no allocation to show."
      : basis === "headline"
        ? "Shares of the total value above."
        : `Shares of the priced-holdings estimate only${portfolio.totals.subtotalIncludesStale ? ", which includes stale prices" : ""}. Holdings without a price are not included.`;

  return (
    <section aria-labelledby="portfolio-allocation-heading" className={`${CARD} p-5 sm:p-7`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="portfolio-allocation-heading" className={SECTION_TITLE}>
          Allocation
        </h2>
        <Segmented label="Group holdings by" options={DIMENSIONS} value={dimension} onChange={setDimension} />
      </div>
      <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-ink-muted">
        {intro} Grouped only by Gekko Studio’s verified mint mappings. Today only the four tokenised Apple products are
        mapped.
      </p>
      {rows.length > 0 ? (
        <ul className="mt-5 grid gap-4" data-testid="allocation">
          {rows.map((g) => (
            <li key={g.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">{g.label}</span>
                <span className="text-sm">
                  <span className="font-semibold">{formatBp(g.bp)}</span> · {formatCents(BigInt(g.cents))}
                </span>
              </div>
              <div className="mt-1.5">
                <ShareBar bp={g.bp} muted={g.kind === "other"} />
              </div>
              {g.kind === "other" ? <p className="mt-1 text-xs text-ink-muted">{g.members.join(", ")}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
