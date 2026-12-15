"use client";

import { useId, useRef, useState } from "react";
import {
  addEntries,
  changeMode,
  excludeFromScenario,
  scaleAndSwitchToProportional,
  scaleTo100,
  setShare,
  splitEqually,
  type AllocationMode,
  type EditOutcome,
  type Plan,
} from "@/lib/studio/allocation";
import type { ProductFacts } from "@/lib/studio/breakdown";
import { gestureBase, type Gesture } from "@/lib/studio/gesture";
import {
  copyScenario,
  otherScenario,
  SCENARIO_IDS,
  SCENARIO_NAMES,
  updateScenario,
  type ScenarioId,
  type StudioDraft,
} from "@/lib/studio/draft";
import {
  bpToInput,
  formatBp,
  formatCents,
  FULL_BP,
  parsePercentInput,
  type ParseResult,
} from "@/lib/studio/units";
import { BUTTON, BUTTON_SOLID, CARD, SECTION_TITLE, ShareBar } from "./ui";

type Update = (change: (current: StudioDraft) => StudioDraft) => void;

export function sliderId(productId: string): string {
  return `studio-share-${productId}`;
}

/** Hypothetical portfolio value, kept exactly as typed and validated on every change. */
export function PortfolioValueField({
  valueInput,
  parsed,
  update,
}: {
  valueInput: string;
  parsed: ParseResult<bigint>;
  update: Update;
}) {
  const id = useId();
  return (
    <div className={`${CARD} px-5 py-5 sm:px-6`}>
      <label htmlFor={id} className="font-display text-xl font-bold">
        Hypothetical portfolio value
      </label>
      <p id={`${id}-help`} className="mt-1 text-sm text-ink-muted">
        In US dollars. A planning number only: typing it does not deposit, move or reserve any money.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div
          className={`flex items-center rounded-2xl border-2 bg-ivory px-3 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-brand ${parsed.ok ? "border-ink" : "border-danger"}`}
        >
          <span aria-hidden="true" className="font-display text-2xl font-bold text-ink-muted">
            $
          </span>
          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            value={valueInput}
            onChange={(e) => {
              const text = e.target.value.slice(0, 40);
              update((d) => ({ ...d, valueInput: text }));
            }}
            aria-invalid={!parsed.ok}
            aria-describedby={`${id}-help ${id}-state`}
            className="w-44 bg-transparent px-1.5 py-2 font-display text-2xl font-bold outline-none"
          />
        </div>
        <p id={`${id}-state`} role="status" className={`text-sm ${parsed.ok ? "text-ink-muted" : "font-semibold text-danger"}`}>
          {parsed.ok ? `Planning with ${formatCents(parsed.value)}` : `${parsed.reason} Amounts are hidden until it is valid.`}
        </p>
      </div>
    </div>
  );
}

function outcomeMessage(outcome: EditOutcome, label: string): string | null {
  switch (outcome.kind) {
    case "capped":
      return `${label} was capped at ${formatBp(outcome.appliedBp)}: that is all that is left of 100%. Lower another share first, or switch to “Keep 100%”.`;
    case "single-product":
      return `With one product, “Keep 100%” holds it at 100%. Switch to “Edit separately” to leave part unallocated.`;
    case "needs-100":
      return `This plan does not total 100%, so shares cannot be kept in proportion. Use “Scale to 100%” or “Edit separately”.`;
    default:
      return null;
  }
}

/** The editor for the active scenario. */
export function PlanEditor({
  draft,
  plan,
  facts,
  update,
}: {
  draft: StudioDraft;
  plan: Plan;
  facts: ReadonlyMap<string, ProductFacts>;
  update: Update;
}) {
  const active = draft.active;
  const scenario = draft.scenarios[active];
  const name = SCENARIO_NAMES[active];
  const other = otherScenario(active);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"proportional" | "copy" | null>(null);
  // The current slider gesture (see lib/studio/gesture.ts).
  const gesture = useRef<Gesture | null>(null);

  const labelOf = (productId: string) => {
    const f = facts.get(productId);
    return f ? `${f.symbol} (${f.issuer})` : "This product";
  };

  function edit(productId: string, bp: number, fromSlider: boolean) {
    const current = draft.scenarios[active];
    const base = fromSlider ? gestureBase(gesture.current, active, productId, current.entries) : current.entries;
    const { scenario: next, outcome } = setShare(current, productId, bp, base);
    gesture.current = fromSlider ? { scenario: active, productId, base, last: next.entries } : null;
    setNotice(outcomeMessage(outcome, labelOf(productId)));
    update((d) => updateScenario(d, active, next));
  }

  function switchMode(mode: AllocationMode) {
    setNotice(null);
    const result = changeMode(scenario, mode);
    if (result.kind === "needs-100") {
      setConfirm("proportional");
      return;
    }
    setConfirm(null);
    update((d) => updateScenario(d, active, result.scenario));
  }

  function setActive(id: ScenarioId) {
    setNotice(null);
    setConfirm(null);
    gesture.current = null;
    update((d) => ({ ...d, active: id }));
  }

  const included = scenario.entries;
  const excluded = scenario.excluded;

  return (
    <section aria-labelledby="studio-plan-heading" className={`${CARD} mt-5 px-5 py-6 sm:px-6`}>
      <h2 id="studio-plan-heading" className={SECTION_TITLE}>
        Plan your split
      </h2>

      {/* Which scenario is being edited */}
      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Scenario to edit">
        {SCENARIO_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === active}
            onClick={() => setActive(id)}
            className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold ${
              id === active ? "border-brand bg-brand text-ivory" : "border-ink/20 hover:border-ink"
            }`}
          >
            {SCENARIO_NAMES[id]}
          </button>
        ))}
      </div>
      <p className="mt-3 rounded-2xl bg-ink px-4 py-3 text-sm text-ivory" aria-live="polite">
        <strong className="font-semibold">You are editing {name}.</strong> {SCENARIO_NAMES[other]} keeps its own products and
        shares; both use the same portfolio value.
      </p>

      {/* Editing mode */}
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">How changes work</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <ModeOption
            checked={scenario.mode === "proportional"}
            onSelect={() => switchMode("proportional")}
            title="Keep 100%"
            body="Changing one share moves the others in proportion, so the plan always totals 100%."
          />
          <ModeOption
            checked={scenario.mode === "manual"}
            onSelect={() => switchMode("manual")}
            title="Edit separately"
            body="Each share changes only when you change it. Anything not assigned stays unallocated."
          />
        </div>
      </fieldset>

      {confirm === "proportional" ? (
        <div role="group" aria-label="Scale to 100% first" className="mt-3 rounded-2xl border-2 border-ink bg-butter px-4 py-3 text-sm">
          <p>
            {name} totals {formatBp(plan.totalBp)}. “Keep 100%” needs a 100% total. Scale every share to 100%, keeping
            their proportions?
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className={BUTTON_SOLID}
              onClick={() => {
                setConfirm(null);
                update((d) => updateScenario(d, active, scaleAndSwitchToProportional(d.scenarios[active])));
              }}
            >
              Scale to 100% and switch
            </button>
            <button type="button" className={BUTTON} onClick={() => setConfirm(null)}>
              Keep editing separately
            </button>
          </div>
        </div>
      ) : null}

      {/* Shares */}
      {included.length === 0 ? (
        <p className="mt-5 rounded-2xl border-2 border-dashed border-ink/20 px-4 py-5 text-sm text-ink-muted">
          {name} has no products. Include one of the Studio products below.
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {plan.lines.map((line) => {
            const f = facts.get(line.productId);
            const label = f ? f.symbol : line.productId;
            const fullLabel = f ? `${f.symbol} issued by ${f.issuer}` : line.productId;
            const amount = line.cents === null ? null : formatCents(line.cents);
            return (
              <li key={line.productId} className="rounded-2xl border border-line bg-ivory px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="min-w-0">
                    <span className="font-display text-lg font-bold">{label}</span>{" "}
                    <span className="text-sm text-ink-muted">
                      {f ? `${f.issuer} · tracks ${f.assetName}` : "Not in the catalogue"}
                    </span>
                  </p>
                  <p className="text-sm tabular-nums">
                    <span className="font-semibold">{amount ?? "—"}</span>
                    <span className="sr-only"> planned for {fullLabel}</span>
                  </p>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    id={sliderId(line.productId)}
                    type="range"
                    min={0}
                    max={FULL_BP}
                    step={10}
                    value={line.bp}
                    aria-label={`Share for ${fullLabel}`}
                    aria-valuetext={`${formatBp(line.bp)}${amount ? `, ${amount}` : ""}`}
                    disabled={scenario.mode === "proportional" && included.length === 1}
                    onChange={(e) => edit(line.productId, Number(e.target.value), true)}
                    className="h-6 min-w-0 flex-1 cursor-pointer accent-brand disabled:cursor-not-allowed"
                  />
                  <PercentField
                    key={`${active}:${line.productId}`}
                    bp={line.bp}
                    label={`Share for ${fullLabel}, in percent`}
                    disabled={scenario.mode === "proportional" && included.length === 1}
                    onCommit={(bp) => edit(line.productId, bp, false)}
                  />
                </div>
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    className="-my-1 py-1 text-xs font-semibold text-ink-muted underline underline-offset-2 hover:text-brand-hover"
                    onClick={() => {
                      setNotice(null);
                      update((d) => updateScenario(d, active, excludeFromScenario(d.scenarios[active], line.productId)));
                    }}
                  >
                    Leave out of {name}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p role="status" aria-live="polite" className={notice ? "mt-3 text-sm font-semibold text-danger" : "sr-only"}>
        {notice ?? ""}
      </p>

      {excluded.length > 0 ? (
        <div className="mt-4">
          <p className="text-sm font-semibold">Left out of {name}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {excluded.map((id) => {
              const f = facts.get(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={BUTTON}
                    onClick={() => {
                      setNotice(null);
                      update((d) => updateScenario(d, active, addEntries(d.scenarios[active], [id])));
                    }}
                    aria-label={`Include ${f ? `${f.symbol} issued by ${f.issuer}` : id} in ${name}`}
                  >
                    + {f ? `${f.symbol} · ${f.issuer}` : id}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-1 text-xs text-ink-muted">Included products start at 0%.</p>
        </div>
      ) : null}

      <TotalMeter plan={plan} name={name} />

      {/* Plan-wide actions */}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={BUTTON}
          disabled={included.length === 0}
          onClick={() => {
            setNotice(null);
            update((d) => updateScenario(d, active, { ...d.scenarios[active], entries: splitEqually(d.scenarios[active].entries) }));
          }}
        >
          Split equally
        </button>
        {scenario.mode === "manual" && included.length > 0 && plan.totalBp !== FULL_BP ? (
          <button
            type="button"
            className={BUTTON}
            onClick={() => {
              setNotice(null);
              update((d) => updateScenario(d, active, { ...d.scenarios[active], entries: scaleTo100(d.scenarios[active].entries) }));
            }}
          >
            Scale to 100%
          </button>
        ) : null}
        <button type="button" className={BUTTON} onClick={() => setConfirm("copy")}>
          Copy {SCENARIO_NAMES[other]} into {name}
        </button>
      </div>
      {confirm === "copy" ? (
        <div role="group" aria-label={`Replace ${name}`} className="mt-3 rounded-2xl border-2 border-ink bg-butter px-4 py-3 text-sm">
          <p>
            Replace {name} with a copy of {SCENARIO_NAMES[other]}? {name}’s current products and shares will be
            overwritten.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className={BUTTON_SOLID}
              onClick={() => {
                setConfirm(null);
                setNotice(null);
                update((d) => copyScenario(d, other, active));
              }}
            >
              Replace {name}
            </button>
            <button type="button" className={BUTTON} onClick={() => setConfirm(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ModeOption({
  checked,
  onSelect,
  title,
  body,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  body: string;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-2xl border-2 px-4 py-3 ${
        checked ? "border-ink bg-ivory" : "border-ink/15 hover:border-ink/40"
      }`}
    >
      <input type="radio" name="studio-mode" checked={checked} onChange={onSelect} className="mt-1 accent-brand" />
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs leading-relaxed text-ink-muted">{body}</span>
      </span>
    </label>
  );
}

/** Typed percentage, committed on Enter or when leaving the field. Invalid text is explained, never applied. */
function PercentField({
  bp,
  label,
  disabled,
  onCommit,
}: {
  bp: number;
  label: string;
  disabled: boolean;
  onCommit: (bp: number) => void;
}) {
  const [text, setText] = useState(bpToInput(bp));
  const [error, setError] = useState<string | null>(null);
  const [shownBp, setShownBp] = useState(bp);
  const id = useId();

  // The share changed elsewhere (slider, proportional move, other scenario):
  // show the new value. Adjusted during render, so focus is kept.
  if (bp !== shownBp) {
    setShownBp(bp);
    setText(bpToInput(bp));
    setError(null);
  }

  function commit() {
    const parsed = parsePercentInput(text);
    if (!parsed.ok) {
      setError(parsed.reason);
      return;
    }
    setError(null);
    if (parsed.value !== bp) onCommit(parsed.value);
  }

  return (
    <span className="relative flex shrink-0 flex-col items-end">
      <span className={`flex items-center rounded-xl border-2 bg-ivory pr-2 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-brand ${error ? "border-danger" : "border-ink/25"}`}>
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          disabled={disabled}
          aria-label={label}
          aria-invalid={error !== null}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => {
            setText(e.target.value.slice(0, 8));
            setError(null);
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              setText(bpToInput(bp));
              setError(null);
            }
          }}
          className="w-16 bg-transparent px-2 py-1 text-right text-sm font-semibold tabular-nums outline-none disabled:text-ink/50"
        />
        <span aria-hidden="true" className="text-sm text-ink-muted">%</span>
      </span>
      {error ? (
        <span id={`${id}-error`} role="alert" className="mt-1 max-w-[14rem] text-right text-xs font-semibold text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}

/** Allocated against 100%, with the unallocated remainder and the plan's state in words. */
function TotalMeter({ plan, name }: { plan: Plan; name: string }) {
  const state =
    plan.status === "empty"
      ? "No products in this scenario."
      : plan.status === "exact"
        ? "Fully allocated: 100%."
        : plan.status === "under"
          ? `${formatBp(plan.unallocatedBp)} unallocated${plan.unallocatedCents !== null ? ` (${formatCents(plan.unallocatedCents)})` : ""}.`
          : `Total is above 100% (${formatBp(plan.totalBp)}). Lower a share: amounts and the preview are unavailable until it is 100% or less.`;
  return (
    <div className="mt-5 rounded-2xl bg-ivory px-4 py-3" aria-labelledby="studio-total-label">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p id="studio-total-label" className="text-sm font-semibold">
          {name} total
        </p>
        <p className="font-display text-xl font-bold tabular-nums">
          {formatBp(plan.totalBp)}
          {plan.allocatedCents !== null ? (
            <span className="ml-2 font-sans text-sm font-semibold text-ink-muted">{formatCents(plan.allocatedCents)}</span>
          ) : null}
        </p>
      </div>
      <div className="mt-2">
        <ShareBar bp={plan.totalBp} />
      </div>
      <p
        role="status"
        className={`mt-2 text-sm ${plan.status === "over" ? "font-semibold text-danger" : "text-ink-muted"}`}
      >
        {plan.status === "over" ? <span aria-hidden="true">⚠ </span> : null}
        {state}
      </p>
    </div>
  );
}
