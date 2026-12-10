"use client";

import { useState } from "react";
import type { Plan } from "@/lib/studio/allocation";
import {
  compareScenarios,
  DIMENSION_LABELS,
  type ComparisonRow,
  type Dimension,
  type ProductFacts,
} from "@/lib/studio/breakdown";
import { SCENARIO_NAMES, type ScenarioId } from "@/lib/studio/draft";
import { formatBp, formatBpDelta, formatCents } from "@/lib/studio/units";
import { BUTTON, CARD, Segmented, SECTION_TITLE, ShareBar } from "./ui";

const DIMENSIONS: readonly { id: Dimension; label: string }[] = (
  ["product", "asset", "issuer", "category"] as const
).map((id) => ({ id, label: DIMENSION_LABELS[id] }));

function statusText(plan: Plan): string {
  switch (plan.status) {
    case "empty":
      return "No products";
    case "exact":
      return "100% allocated";
    case "under":
      return `${formatBp(plan.unallocatedBp)} unallocated`;
    case "over":
      return `Above 100% (${formatBp(plan.totalBp)})`;
  }
}

/**
 * Scenario A and B side by side. Scenario identity is carried by position
 * and its name, never by colour; changes are neutral (B minus A, in
 * percentage points), not good or bad.
 */
export function ScenarioComparison({
  plans,
  active,
  facts,
  onEdit,
}: {
  plans: Record<ScenarioId, Plan>;
  active: ScenarioId;
  facts: ReadonlyMap<string, ProductFacts>;
  onEdit: (id: ScenarioId) => void;
}) {
  const [dimension, setDimension] = useState<Dimension>("product");
  const rows = compareScenarios(plans.a, plans.b, dimension, facts);
  const noun = DIMENSION_LABELS[dimension].toLowerCase();

  return (
    <section aria-labelledby="studio-compare-heading" className={`${CARD} mt-8 px-4 py-6 sm:px-6`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="studio-compare-heading" className={SECTION_TITLE}>
            Scenario A and Scenario B
          </h2>
          <p className="mt-1 max-w-prose text-sm text-ink-muted">
            The same portfolio value split two ways. “Change” is Scenario B minus Scenario A, in percentage points. It
            shows a difference, not whether either plan is better.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["a", "b"] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={BUTTON}
              disabled={id === active}
              onClick={() => onEdit(id)}
            >
              {id === active ? `Editing ${SCENARIO_NAMES[id]}` : `Edit ${SCENARIO_NAMES[id]}`}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <Segmented label="Compare by" options={DIMENSIONS} value={dimension} onChange={setDimension} />
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">Neither scenario has products yet.</p>
      ) : (
        <>
          {/* Wider screens: a table */}
          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-line md:block">
            <table className="w-full table-fixed border-collapse text-sm">
              <caption className="sr-only">Scenario A and Scenario B by {noun}</caption>
              <colgroup>
                <col className="w-[28%]" />
                <col />
                <col />
                <col className="w-[16%]" />
              </colgroup>
              <thead className="bg-ink text-left text-xs font-bold tracking-[0.12em] text-ivory uppercase">
                <tr>
                  <th scope="col" className="px-4 py-2.5">{DIMENSION_LABELS[dimension]}</th>
                  <th scope="col" className="px-4 py-2.5">{SCENARIO_NAMES.a}{active === "a" ? " · editing" : ""}</th>
                  <th scope="col" className="px-4 py-2.5">{SCENARIO_NAMES.b}{active === "b" ? " · editing" : ""}</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-ivory">
                {rows.map((row) => (
                  <tr key={row.key}>
                    <th scope="row" className="px-4 py-3 text-left align-top font-semibold">
                      {row.label}
                      {row.detail ? <span className="block text-xs font-normal text-ink-muted">{row.detail}</span> : null}
                    </th>
                    <td className="px-4 py-3 align-top"><Share value={row.a} plan={plans.a} /></td>
                    <td className="px-4 py-3 align-top"><Share value={row.b} plan={plans.b} /></td>
                    <td className="px-4 py-3 text-right align-top font-semibold tabular-nums">{formatBpDelta(row.deltaBp)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-ink bg-stone">
                <tr>
                  <th scope="row" className="px-4 py-3 text-left">Total allocated</th>
                  <td className="px-4 py-3"><Total plan={plans.a} /></td>
                  <td className="px-4 py-3"><Total plan={plans.b} /></td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatBpDelta(plans.b.totalBp - plans.a.totalBp)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Small screens: one card per row, A above B */}
          <ul className="mt-4 space-y-3 md:hidden" aria-label={`Scenario A and Scenario B by ${noun}`}>
            {rows.map((row) => (
              <MobileRow key={row.key} row={row} plans={plans} />
            ))}
            <li className="rounded-2xl border-2 border-ink bg-ivory px-3.5 py-3 sm:px-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">Total allocated</p>
                <MobileChange deltaBp={plans.b.totalBp - plans.a.totalBp} />
              </div>
              <div className="mt-2.5 space-y-2.5 text-sm">
                {(["a", "b"] as const).map((id) => (
                  <div key={id}>
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="text-xs font-bold tracking-[0.1em] uppercase">{SCENARIO_NAMES[id]}</span>
                      <span className="tabular-nums">
                        <span className="font-semibold">{formatBp(plans[id].totalBp)}</span>
                        {plans[id].allocatedCents !== null ? (
                          <span className="text-ink-muted">{" · "}{formatCents(plans[id].allocatedCents)}</span>
                        ) : null}
                      </span>
                    </p>
                    <p className={`text-right text-xs ${plans[id].status === "over" ? "font-semibold text-cherry-deep" : "text-ink-muted"}`}>
                      {statusText(plans[id])}
                    </p>
                  </div>
                ))}
              </div>
            </li>
          </ul>
        </>
      )}
    </section>
  );
}

function Share({ value, plan }: { value: ComparisonRow["a"]; plan: Plan }) {
  if (value === null) return <span className="text-ink-muted">Not in this scenario</span>;
  return (
    <span className="block">
      <span className="flex items-baseline justify-between gap-2 tabular-nums">
        <span className="font-semibold">{formatBp(value.bp)}</span>
        <span className="text-ink-muted">{value.cents !== null ? formatCents(value.cents) : plan.status === "over" ? "No amount" : "—"}</span>
      </span>
      <span className="mt-1.5 block"><ShareBar bp={value.bp} size="sm" /></span>
    </span>
  );
}

function Total({ plan }: { plan: Plan }) {
  return (
    <span className="block tabular-nums">
      <span className="font-semibold">{formatBp(plan.totalBp)}</span>
      {plan.allocatedCents !== null ? <span className="ml-2 text-ink-muted">{formatCents(plan.allocatedCents)}</span> : null}
      <span className={`block text-xs ${plan.status === "over" ? "font-semibold text-cherry-deep" : "text-ink-muted"}`}>
        {statusText(plan)}
      </span>
    </span>
  );
}

function MobileChange({ deltaBp }: { deltaBp: number }) {
  return (
    <p className="shrink-0 text-right leading-tight">
      <span className="block text-[0.6875rem] font-bold tracking-[0.1em] text-ink-muted uppercase">Change</span>
      <span className="text-sm font-semibold tabular-nums">{formatBpDelta(deltaBp)}</span>
    </p>
  );
}

/** One scenario on a mobile card: name, share and amount on one line, bar below. */
function MobileShare({ id, value, plan }: { id: ScenarioId; value: ComparisonRow["a"]; plan: Plan }) {
  const amount = value?.cents != null ? formatCents(value.cents) : plan.status === "over" ? "No amount" : "—";
  return (
    <div>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-xs font-bold tracking-[0.1em] uppercase">{SCENARIO_NAMES[id]}</span>
        {value === null ? (
          <span className="text-ink-muted">Not in this scenario</span>
        ) : (
          <span className="tabular-nums">
            <span className="font-semibold">{formatBp(value.bp)}</span>
            <span className="text-ink-muted">{" · "}{amount}</span>
          </span>
        )}
      </p>
      {value !== null ? (
        <span className="mt-1.5 block">
          <ShareBar bp={value.bp} size="sm" />
        </span>
      ) : null}
    </div>
  );
}

function MobileRow({ row, plans }: { row: ComparisonRow; plans: Record<ScenarioId, Plan> }) {
  return (
    <li className="rounded-2xl border border-line bg-ivory px-3.5 py-3 sm:px-4">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 leading-snug font-semibold">
          {row.label}
          {row.detail ? <span className="block text-xs font-normal text-ink-muted">{row.detail}</span> : null}
        </p>
        <MobileChange deltaBp={row.deltaBp} />
      </div>
      <div className="mt-2.5 space-y-2.5 text-sm">
        <MobileShare id="a" value={row.a} plan={plans.a} />
        <MobileShare id="b" value={row.b} plan={plans.b} />
      </div>
    </li>
  );
}
