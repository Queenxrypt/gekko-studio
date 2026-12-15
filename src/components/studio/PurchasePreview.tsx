"use client";

import Link from "next/link";
import { getProductsByIds } from "@/lib/catalogue";
import type { Plan } from "@/lib/studio/allocation";
import type { ProductFacts } from "@/lib/studio/breakdown";
import { formatBp, formatCents } from "@/lib/studio/units";
import { CARD, SECTION_TITLE } from "./ui";

/**
 * A planning preview of the active scenario, broken down by individual
 * product (PRODUCT_SPEC.md §6.4). It is not an order or a basket: there is
 * no buy button and no wallet request. Each line links to that single
 * product in Trade, where its purchase checks are shown. Token quantities
 * are not estimated, because they would need a live price and route.
 */
export function PurchasePreview({
  plan,
  scenarioName,
  facts,
  valueError,
}: {
  plan: Plan;
  scenarioName: string;
  facts: ReadonlyMap<string, ProductFacts>;
  /** Why the portfolio value is invalid, or null when it is valid. */
  valueError: string | null;
}) {
  const mints = new Map(getProductsByIds(plan.lines.map((l) => l.productId)).map((p) => [p.id, p.mint]));
  const lines = plan.lines.filter((l) => l.bp > 0);
  const zeroLines = plan.lines.filter((l) => l.bp === 0);

  let unavailable: string | null = null;
  if (plan.status === "empty") unavailable = `${scenarioName} has no products.`;
  else if (plan.status === "over")
    unavailable = `${scenarioName} totals ${formatBp(plan.totalBp)}, above 100%. Lower a share to see the preview.`;
  else if (valueError) unavailable = `Enter a valid portfolio value to see amounts. ${valueError}`;
  else if (lines.length === 0) unavailable = `Nothing is allocated in ${scenarioName} yet.`;

  return (
    <section aria-labelledby="studio-preview-heading" className={`${CARD} mt-8 overflow-hidden`}>
      <div className="px-5 pt-6 sm:px-6">
        <p className="text-xs font-bold tracking-[0.14em] text-brand uppercase">Planning preview · not an order</p>
        <h2 id="studio-preview-heading" className={`${SECTION_TITLE} mt-1`}>
          Purchase preview for {scenarioName}
        </h2>
        <p className="mt-2 max-w-prose text-sm leading-snug text-ink-muted">
          <strong className="font-semibold text-ink">A hypothetical preview.</strong> Nothing is bought in Studio and no
          transaction takes place. Whether each product is available to you is checked separately, in Trade.
        </p>
      </div>

      {unavailable ? (
        <p role="status" className="mx-5 mt-4 mb-5 rounded-2xl border-2 border-dashed border-ink/20 px-4 py-5 text-sm sm:mx-6">
          <span className="font-semibold">Preview unavailable.</span> {unavailable}
        </p>
      ) : (
        // One band: each product's planned amount, then the totals that close it.
        <div className="mt-4 border-y border-line bg-ivory">
          <ol className="divide-y divide-line">
            {lines.map((line, i) => {
              const f = facts.get(line.productId);
              const mint = mints.get(line.productId);
              return (
                <li key={line.productId} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-5 py-3.5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-6">
                  <span aria-hidden="true" className="hidden font-display text-lg leading-tight font-extrabold text-brand sm:block">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold leading-tight">
                      {f?.symbol ?? line.productId}{" "}
                      <span className="font-sans text-sm font-normal text-ink-muted">
                        {f ? `issued by ${f.issuer} · tracks ${f.assetName} · Solana` : ""}
                      </span>
                    </p>
                    {mint ? (
                      <p className="mt-1 font-mono text-xs break-all text-ink-muted">
                        <span className="sr-only">Solana mint: </span>
                        {mint}
                      </p>
                    ) : null}
                    <Link
                      href={`/trade?product=${line.productId}`}
                      className="-mb-1 inline-block py-1 text-xs font-semibold text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2"
                      aria-label={`View trade details for ${f?.symbol ?? line.productId} by ${f?.issuer ?? "its issuer"}`}
                    >
                      View trade details
                    </Link>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-xl leading-tight font-bold tabular-nums sm:text-2xl">
                      {line.cents !== null ? formatCents(line.cents) : "—"}
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums sm:text-sm">{formatBp(line.bp)} of the plan</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <dl className="grid gap-x-6 gap-y-0.5 border-t-2 border-ink px-5 py-3 text-sm grid-cols-[minmax(0,1fr)_auto] sm:px-6">
            <dt className="font-semibold">Planned across {lines.length} {lines.length === 1 ? "product" : "products"}</dt>
            <dd className="text-right font-semibold tabular-nums">
              {plan.allocatedCents !== null ? formatCents(plan.allocatedCents) : "—"} ({formatBp(plan.totalBp)})
            </dd>
            <dt className="text-ink-muted">Unallocated</dt>
            <dd className="text-right text-ink-muted tabular-nums">
              {plan.unallocatedCents !== null ? formatCents(plan.unallocatedCents) : "—"} ({formatBp(plan.unallocatedBp)})
            </dd>
            <dt className="text-ink-muted">Portfolio value</dt>
            <dd className="text-right text-ink-muted tabular-nums">
              {plan.valueCents !== null ? formatCents(plan.valueCents) : "—"}
            </dd>
          </dl>
        </div>
      )}

      <div className="px-5 pt-3 pb-5 text-xs leading-snug text-ink-muted sm:px-6">
        {zeroLines.length > 0 ? (
          <p>
            Not in this preview (0%):{" "}
            {zeroLines.map((l) => facts.get(l.productId)?.symbol ?? l.productId).join(", ")}.
          </p>
        ) : null}
        <p className={zeroLines.length > 0 ? "mt-0.5" : undefined}>
          Amounts are planned US dollar figures, split to the cent. Token quantities are not estimated: they would depend
          on a live price and route at the time. Fees, price movement and slippage are not included.
        </p>
      </div>
    </section>
  );
}
