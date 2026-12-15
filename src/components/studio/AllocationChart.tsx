"use client";

import { useId, useState } from "react";
import type { Plan } from "@/lib/studio/allocation";
import {
  DIMENSION_LABELS,
  groupKeysInOrder,
  groupPlan,
  largestGroups,
  type Dimension,
  type Group,
  type ProductFacts,
} from "@/lib/studio/breakdown";
import { formatBp, formatCents } from "@/lib/studio/units";
import { sliderId } from "./PlanEditor";
import { CARD, Segmented } from "./ui";

const DIMENSIONS: readonly { id: Dimension; label: string }[] = (
  ["product", "asset", "issuer", "category"] as const
).map((id) => ({ id, label: DIMENSION_LABELS[id] }));

const DIMENSION_NOUN: Record<Dimension, string> = {
  product: "product",
  asset: "underlying asset",
  issuer: "issuer",
  category: "category",
};

/**
 * Visual slots from the approved palette only. Brand green and ink are both
 * very dark (1.4:1 against each other), so they are never neighbours: lavender
 * sits between them. Lavender and butter are faint on ivory, so they carry an
 * ink outline. A fifth group or more gets a neutral striped fill: no colour is
 * reused or invented. Every slot also has a number, and every row is named,
 * so colour is never the only way to tell items apart.
 */
const SLOTS = [
  { fill: "bg-brand", text: "text-ivory", light: false },
  { fill: "bg-lavender", text: "text-ink", light: true },
  { fill: "bg-ink", text: "text-ivory", light: false },
  { fill: "bg-butter", text: "text-ink", light: true },
] as const;

const STRIPES = {
  backgroundImage:
    "repeating-linear-gradient(135deg, color-mix(in srgb, var(--color-ink) 45%, transparent) 0 1.5px, transparent 1.5px 6px)",
};

function slotStyle(index: number): { className: string; style?: React.CSSProperties } {
  const slot = SLOTS[index];
  if (!slot) return { className: "bg-line text-ink ring-1 ring-inset ring-ink/40", style: STRIPES };
  return { className: `${slot.fill} ${slot.text}${slot.light ? " ring-1 ring-inset ring-ink/40" : ""}` };
}

function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/**
 * Where the active scenario is concentrated, by product, underlying asset,
 * issuer or category. Each group has a numbered swatch from the approved
 * palette, and each row names its group and prints its share and amount,
 * so nothing depends on telling colours apart. Hovering or
 * focusing a row shows its detail; a product row jumps to its control.
 */
export function AllocationChart({
  plan,
  scenarioName,
  facts,
  studioIds,
}: {
  plan: Plan;
  scenarioName: string;
  facts: ReadonlyMap<string, ProductFacts>;
  /** Products in Studio, in the order added: gives each group a stable number and colour. */
  studioIds: readonly string[];
}) {
  const [dimension, setDimension] = useState<Dimension>("product");
  const [highlight, setHighlight] = useState<string | null>(null);
  const groups = groupPlan(plan, dimension, facts);
  const order = groupKeysInOrder(studioIds, dimension, facts);
  const slotOf = (key: string) => {
    const i = order.indexOf(key);
    return i === -1 ? order.length : i;
  };
  const largest = largestGroups(groups);
  const noun = DIMENSION_NOUN[dimension];

  let summary: string;
  if (plan.status === "empty") summary = `${scenarioName} has no products yet.`;
  else if (largest.length === 0) summary = `Nothing is allocated in ${scenarioName} yet.`;
  else if (groups.length === 1)
    summary = `Every allocated share in ${scenarioName} is in one ${noun}: ${groups[0].label}.`;
  else
    summary = `Largest ${noun} share in ${scenarioName}: ${joinNames(largest.map((g) => g.label))}, ${formatBp(largest[0].bp)}${largest.length > 1 ? " each" : ""}.`;

  return (
    <section aria-labelledby="studio-chart-heading" className={`${CARD} px-5 py-6 sm:px-6`}>
      <h2 id="studio-chart-heading" className="font-display text-2xl font-bold tracking-tight">
        Where {scenarioName} is concentrated
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        From your own plan and the catalogue’s recorded product, issuer, asset and category. Nothing is scored.
      </p>

      <div className="mt-4">
        <Segmented label="Group the plan by" options={DIMENSIONS} value={dimension} onChange={setDimension} />
      </div>

      <p className="mt-4 font-display text-lg font-bold leading-snug" aria-live="polite">
        {summary}
      </p>

      {plan.status === "over" ? (
        <p className="mt-2 text-sm font-semibold text-danger">
          <span aria-hidden="true">⚠ </span>The total is above 100%, so the bars show shares only and no amounts.
        </p>
      ) : null}

      {groups.length > 0 ? (
        <>
          <SplitBar groups={groups} plan={plan} slotOf={slotOf} highlight={highlight} />
          <ul className="mt-3 space-y-1" aria-label={`${scenarioName} by ${noun}`}>
            {groups.map((g) => (
              <ChartRow
                key={g.key}
                group={g}
                dimension={dimension}
                facts={facts}
                slot={slotOf(g.key)}
                onHighlight={setHighlight}
              />
            ))}
            {plan.unallocatedBp > 0 && plan.status !== "empty" ? (
              <li className="flex gap-3 rounded-xl px-2 py-2">
                <span aria-hidden="true" className="mt-0.5 size-6 shrink-0 rounded-md border-2 border-dashed border-ink/40" />
                <span className="min-w-0 flex-1">
                  <RowText label="Unallocated" detail="Part of the value not assigned to a product" bp={plan.unallocatedBp} cents={plan.unallocatedCents} />
                  <span className="mt-1.5 block">
                    <RowBar bp={plan.unallocatedBp} unallocated />
                  </span>
                </span>
              </li>
            ) : null}
          </ul>
        </>
      ) : null}

      {dimension === "asset" || dimension === "category" ? (
        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          Grouping uses the catalogue. Different tokens that track the same {noun === "category" ? "category of asset" : "asset"} still
          count as one {noun} here, even when their issuers and terms differ.
        </p>
      ) : null}
    </section>
  );
}

function RowText({ label, detail, bp, cents }: { label: string; detail: string | null; bp: number; cents: bigint | null }) {
  return (
    <span className="flex items-baseline justify-between gap-3">
      <span className="min-w-0">
        <span className="font-semibold">{label}</span>
        {detail ? <span className="block text-xs text-ink-muted"> {detail}</span> : null}
      </span>
      <span className="shrink-0 text-sm tabular-nums">
        <span className="font-semibold">{formatBp(bp)}</span>
        {cents !== null ? <span className="text-ink-muted">{" · "}{formatCents(cents)}</span> : null}
      </span>
    </span>
  );
}

/**
 * The whole split in one tall bar: one block per group (2px gaps), plus the
 * unallocated part as an empty dashed block. Numbers match the rows below.
 * Above 100%, blocks are scaled to the total so they show shares only.
 */
function SplitBar({
  groups,
  plan,
  slotOf,
  highlight,
}: {
  groups: readonly Group[];
  plan: Plan;
  slotOf: (key: string) => number;
  highlight: string | null;
}) {
  const parts = groups.filter((g) => g.bp > 0);
  const unallocated = plan.status === "over" ? 0 : plan.unallocatedBp;
  const whole = parts.reduce((s, g) => s + g.bp, 0) + unallocated;
  if (whole === 0) return null;
  return (
    <div aria-hidden="true" className="mt-4 flex h-7 w-full gap-[2px]">
      {parts.map((g) => {
        const slot = slotOf(g.key);
        const { className, style } = slotStyle(slot);
        const wide = (g.bp / whole) * 100 >= 6;
        return (
          <span
            key={g.key}
            className={`flex min-w-1 items-center overflow-hidden rounded px-1.5 text-xs font-bold tabular-nums transition-opacity ${className} ${
              highlight !== null && highlight !== g.key ? "opacity-30" : ""
            }`}
            style={{ ...style, flexGrow: g.bp, flexBasis: 0 }}
          >
            {wide ? slot + 1 : null}
          </span>
        );
      })}
      {unallocated > 0 ? (
        <span
          className="min-w-1 rounded border-2 border-dashed border-ink/40"
          style={{ flexGrow: unallocated, flexBasis: 0 }}
        />
      ) : null}
    </div>
  );
}

/** A row's own bar against 100%, in the row's colour (neutral track). */
function RowBar({ bp, slot, unallocated = false }: { bp: number; slot?: number; unallocated?: boolean }) {
  const width = Math.min(100, Math.max(0, (bp / 10_000) * 100));
  const look = unallocated ? { className: "border border-dashed border-ink/50 bg-ivory" } : slotStyle(slot ?? 0);
  return (
    <span aria-hidden="true" className="block h-2.5 w-full overflow-hidden rounded-full bg-ink/[0.07]">
      {bp > 0 ? (
        <span
          className={`block h-full rounded-full ${look.className}`}
          style={{ ...("style" in look ? look.style : undefined), width: `${width}%`, minWidth: "4px" }}
        />
      ) : null}
    </span>
  );
}

function ChartRow({
  group,
  dimension,
  facts,
  slot,
  onHighlight,
}: {
  group: Group;
  dimension: Dimension;
  facts: ReadonlyMap<string, ProductFacts>;
  slot: number;
  onHighlight: (key: string | null) => void;
}) {
  const members = group.productIds.map((id) => facts.get(id)).filter((f): f is ProductFacts => f !== undefined);
  const isProduct = dimension === "product";
  const tipId = useId();
  const swatch = slotStyle(slot);
  const body = (
    <span className="flex gap-3">
      <span
        aria-hidden="true"
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums ${swatch.className}`}
        style={swatch.style}
      >
        {slot + 1}
      </span>
      <span className="min-w-0 flex-1">
        <RowText label={group.label} detail={group.detail} bp={group.bp} cents={group.cents} />
        <span className="mt-1.5 block">
          <RowBar bp={group.bp} slot={slot} />
        </span>
      </span>
    </span>
  );

  return (
    <li
      className="group/row relative"
      onMouseEnter={() => onHighlight(group.key)}
      onMouseLeave={() => onHighlight(null)}
      onFocus={() => onHighlight(group.key)}
      onBlur={() => onHighlight(null)}
    >
      {isProduct ? (
        <button
          type="button"
          onClick={() => {
            const slider = document.getElementById(sliderId(group.key));
            slider?.scrollIntoView({ block: "center", behavior: "smooth" });
            slider?.focus({ preventScroll: true });
          }}
          aria-describedby={tipId}
          aria-label={`${group.label}, ${group.detail ?? ""}: ${formatBp(group.bp)}${group.cents !== null ? `, ${formatCents(group.cents)}` : ""}. Edit this share.`}
          className="block w-full rounded-xl px-2 py-2 text-left hover:bg-lavender/25 focus-visible:bg-lavender/25"
        >
          {body}
        </button>
      ) : (
        <div tabIndex={0} aria-describedby={tipId} className="rounded-xl px-2 py-2 outline-offset-2 hover:bg-lavender/25 focus-visible:bg-lavender/25">
          {body}
        </div>
      )}
      {/* Hover / focus detail */}
      <div
        id={tipId}
        role="tooltip"
        className="pointer-events-none invisible absolute top-full right-2 z-10 mt-1 w-64 rounded-2xl bg-ink px-4 py-3 text-xs text-ivory opacity-0 shadow-lg transition-opacity group-focus-within/row:visible group-focus-within/row:opacity-100 group-hover/row:visible group-hover/row:opacity-100"
      >
        <p className="font-semibold">{group.label}</p>
        <p className="mt-1 tabular-nums">
          {formatBp(group.bp)} of the portfolio value{group.cents !== null ? ` · ${formatCents(group.cents)}` : ""}
        </p>
        {isProduct && members[0] ? (
          <p className="mt-1 text-ivory/80">
            Issued by {members[0].issuer} · tracks {members[0].assetName} · {members[0].categoryLabel}. Click to edit.
          </p>
        ) : (
          <p className="mt-1 text-ivory/80">
            {members.length} {members.length === 1 ? "product" : "products"}: {members.map((m) => `${m.symbol} (${m.issuer})`).join(", ")}
          </p>
        )}
      </div>
    </li>
  );
}
