/**
 * Studio allocation maths (PRODUCT_SPEC.md §6.4). Pure functions on integer
 * basis points and integer cents; no floating point anywhere.
 *
 * A scenario is a plan, not a holding or an order. Nothing here knows about
 * prices, token quantities, wallets or purchase eligibility.
 */

import { FULL_BP } from "./units";

export type AllocationMode = "proportional" | "manual";

export interface AllocationEntry {
  readonly productId: string;
  /** Share of the portfolio value, integer basis points 0..10,000. */
  readonly bp: number;
}

export interface Scenario {
  readonly mode: AllocationMode;
  /** Products included in this scenario, in the order they were added. */
  readonly entries: readonly AllocationEntry[];
  /** Studio products deliberately left out of this scenario. */
  readonly excluded: readonly string[];
}

export const EMPTY_SCENARIO: Scenario = Object.freeze({
  mode: "proportional",
  entries: Object.freeze([]) as readonly AllocationEntry[],
  excluded: Object.freeze([]) as readonly string[],
});

/**
 * Split an integer total across weights so the parts sum to the total
 * exactly (largest-remainder method). Ties go to the earlier position, so the
 * result is deterministic. All-zero weights split the total equally.
 */
export function distribute(weights: readonly bigint[], total: bigint): bigint[] {
  if (weights.length === 0) return [];
  if (total < BigInt(0)) throw new RangeError("total must not be negative");
  if (weights.some((w) => w < BigInt(0))) throw new RangeError("weights must not be negative");
  const sum = weights.reduce((a, b) => a + b, BigInt(0));
  const effective = sum === BigInt(0) ? weights.map(() => BigInt(1)) : weights;
  const effectiveSum = sum === BigInt(0) ? BigInt(weights.length) : sum;

  const parts = effective.map((w) => (w * total) / effectiveSum);
  const remainders = effective.map((w, i) => ({ i, r: (w * total) % effectiveSum }));
  let left = total - parts.reduce((a, b) => a + b, BigInt(0));
  remainders.sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
  for (const { i } of remainders) {
    if (left === BigInt(0)) break;
    parts[i] += BigInt(1);
    left -= BigInt(1);
  }
  return parts;
}

/** Basis-point version of distribute for share weights (always small integers). */
function distributeBp(weights: readonly number[], total: number): number[] {
  return distribute(weights.map(BigInt), BigInt(total)).map(Number);
}

export function totalBp(entries: readonly AllocationEntry[]): number {
  return entries.reduce((sum, e) => sum + e.bp, 0);
}

function clampBp(bp: number): number {
  if (!Number.isFinite(bp)) return 0;
  return Math.min(FULL_BP, Math.max(0, Math.round(bp)));
}

/** Equal split of 100% across the entries (remainder to the earliest). */
export function splitEqually(entries: readonly AllocationEntry[]): AllocationEntry[] {
  const parts = distributeBp(entries.map(() => 1), FULL_BP);
  return entries.map((e, i) => ({ productId: e.productId, bp: parts[i] }));
}

/**
 * Scale the current shares so they total exactly 100%, keeping their
 * proportions. All-zero shares become an equal split.
 */
export function scaleTo100(entries: readonly AllocationEntry[]): AllocationEntry[] {
  const parts = distributeBp(entries.map((e) => e.bp), FULL_BP);
  return entries.map((e, i) => ({ productId: e.productId, bp: parts[i] }));
}

export type EditOutcome =
  | { kind: "applied" }
  /** Manual mode: the request was above the headroom and was lowered to it. */
  | { kind: "capped"; requestedBp: number; appliedBp: number }
  /** Proportional mode with one product: it must hold 100%. */
  | { kind: "single-product" }
  /** Proportional mode needs a 100% total first (never rescaled silently). */
  | { kind: "needs-100" }
  | { kind: "unknown-product" };

export interface EditResult {
  readonly entries: AllocationEntry[];
  readonly outcome: EditOutcome;
}

/**
 * Proportional edit: set one product's share and spread the rest of 100%
 * across the other products in proportion to their shares in `base`.
 *
 * `base` is the plan at the start of the gesture (for example when a slider
 * was grabbed). Computing from it, rather than from the previous step of the
 * same drag, keeps the other products' proportions intact: dragging one
 * product to 100% and back restores them. When every other product is at 0%,
 * the rest is split equally.
 */
export function setShareProportional(
  base: readonly AllocationEntry[],
  productId: string,
  requestedBp: number,
): EditResult {
  const index = base.findIndex((e) => e.productId === productId);
  if (index === -1) return { entries: [...base], outcome: { kind: "unknown-product" } };
  if (totalBp(base) !== FULL_BP) return { entries: [...base], outcome: { kind: "needs-100" } };
  if (base.length === 1) {
    return { entries: [{ productId, bp: FULL_BP }], outcome: { kind: "single-product" } };
  }
  const bp = clampBp(requestedBp);
  const others = base.filter((_, i) => i !== index);
  const parts = distributeBp(others.map((e) => e.bp), FULL_BP - bp);
  let k = 0;
  const entries = base.map((e, i) => (i === index ? { productId, bp } : { productId: e.productId, bp: parts[k++] }));
  return { entries, outcome: { kind: "applied" } };
}

/**
 * Manual edit: set one product's share and leave every other share as it is.
 * The share is capped at what is left of 100%, so the total can never go
 * above 100%. Any part of 100% not assigned stays visible as unallocated.
 */
export function setShareManual(
  entries: readonly AllocationEntry[],
  productId: string,
  requestedBp: number,
): EditResult {
  const index = entries.findIndex((e) => e.productId === productId);
  if (index === -1) return { entries: [...entries], outcome: { kind: "unknown-product" } };
  const requested = clampBp(requestedBp);
  const othersTotal = totalBp(entries) - entries[index].bp;
  const headroom = Math.max(0, FULL_BP - othersTotal);
  const bp = Math.min(requested, headroom);
  const next = entries.map((e, i) => (i === index ? { productId, bp } : e));
  const outcome: EditOutcome =
    bp < requested ? { kind: "capped", requestedBp: requested, appliedBp: bp } : { kind: "applied" };
  return { entries: next, outcome };
}

/** Apply an edit in the scenario's mode. */
export function setShare(
  scenario: Scenario,
  productId: string,
  requestedBp: number,
  base: readonly AllocationEntry[] = scenario.entries,
): { scenario: Scenario; outcome: EditOutcome } {
  const result =
    scenario.mode === "proportional"
      ? setShareProportional(base, productId, requestedBp)
      : setShareManual(scenario.entries, productId, requestedBp);
  return { scenario: { ...scenario, entries: result.entries }, outcome: result.outcome };
}

/**
 * Remove products from a scenario. In proportional mode their share goes to
 * the remaining products in proportion (an equal split if those are all at
 * 0%), so the total stays 100%. In manual mode the share becomes unallocated:
 * the other products' shares are never changed.
 */
export function removeEntries(scenario: Scenario, productIds: ReadonlySet<string>): Scenario {
  const kept = scenario.entries.filter((e) => !productIds.has(e.productId));
  if (kept.length === scenario.entries.length) return scenario;
  const removedShare = totalBp(scenario.entries) - totalBp(kept);
  const entries =
    scenario.mode === "proportional" && kept.length > 0 && removedShare > 0 ? scaleTo100(kept) : kept;
  return { ...scenario, entries };
}

/**
 * Add products to a scenario. A scenario with no products yet starts with
 * an equal split; otherwise new products start at 0%, so the existing
 * shares (including manual ones) are never changed by an addition.
 */
export function addEntries(scenario: Scenario, productIds: readonly string[]): Scenario {
  const present = new Set(scenario.entries.map((e) => e.productId));
  const fresh = [...new Set(productIds)].filter((id) => !present.has(id));
  if (fresh.length === 0) return scenario;
  const excluded = scenario.excluded.filter((id) => !fresh.includes(id));
  if (scenario.entries.length === 0) {
    return { ...scenario, excluded, entries: splitEqually(fresh.map((productId) => ({ productId, bp: 0 }))) };
  }
  return { ...scenario, excluded, entries: [...scenario.entries, ...fresh.map((productId) => ({ productId, bp: 0 }))] };
}

/** Leave a Studio product out of this scenario (it stays in Studio). */
export function excludeFromScenario(scenario: Scenario, productId: string): Scenario {
  const without = removeEntries(scenario, new Set([productId]));
  if (without.excluded.includes(productId)) return without;
  return { ...without, excluded: [...without.excluded, productId] };
}

/**
 * Bring a scenario in line with the products currently in Studio:
 * products removed from Studio leave the scenario (see removeEntries), new
 * Studio products join it (see addEntries) unless this scenario excludes
 * them, and exclusions of products no longer in Studio are forgotten.
 */
export function reconcileScenario(scenario: Scenario, studioIds: readonly string[]): Scenario {
  const pool = new Set(studioIds);
  const gone = new Set(scenario.entries.map((e) => e.productId).filter((id) => !pool.has(id)));
  let next = removeEntries(scenario, gone);
  const excluded = next.excluded.filter((id) => pool.has(id));
  if (excluded.length !== next.excluded.length) next = { ...next, excluded };
  const present = new Set(next.entries.map((e) => e.productId));
  const toAdd = studioIds.filter((id) => !present.has(id) && !excluded.includes(id));
  return addEntries(next, toAdd);
}

export type ModeChange =
  | { kind: "switched"; scenario: Scenario }
  /** The plan does not total 100%: the user must choose to scale it first. */
  | { kind: "needs-100"; totalBp: number };

/**
 * Change the editing mode. Manual keeps every share. Proportional requires a
 * 100% total (or an empty plan); otherwise nothing changes and the caller
 * asks the user whether to scale to 100%.
 */
export function changeMode(scenario: Scenario, mode: AllocationMode): ModeChange {
  if (mode === scenario.mode) return { kind: "switched", scenario };
  if (mode === "manual") return { kind: "switched", scenario: { ...scenario, mode } };
  const total = totalBp(scenario.entries);
  if (scenario.entries.length > 0 && total !== FULL_BP) return { kind: "needs-100", totalBp: total };
  return { kind: "switched", scenario: { ...scenario, mode } };
}

/** Scale to 100% and switch to proportional, after the user chose to. */
export function scaleAndSwitchToProportional(scenario: Scenario): Scenario {
  return { ...scenario, mode: "proportional", entries: scaleTo100(scenario.entries) };
}

export type AllocationStatus = "empty" | "under" | "exact" | "over";

export function allocationStatus(entries: readonly AllocationEntry[]): AllocationStatus {
  if (entries.length === 0) return "empty";
  const total = totalBp(entries);
  if (total === FULL_BP) return "exact";
  return total < FULL_BP ? "under" : "over";
}

export interface PlannedLine {
  readonly productId: string;
  readonly bp: number;
  /** Hypothetical amount; null when no valid portfolio value or total is above 100%. */
  readonly cents: bigint | null;
}

export interface Plan {
  readonly lines: readonly PlannedLine[];
  readonly status: AllocationStatus;
  readonly totalBp: number;
  /** Part of 100% not assigned (0 when exact or over). */
  readonly unallocatedBp: number;
  readonly allocatedCents: bigint | null;
  readonly unallocatedCents: bigint | null;
  readonly valueCents: bigint | null;
}

/**
 * Turn shares into hypothetical amounts. Amounts are split by largest
 * remainder across the products and the unallocated part together, so
 * products + unallocated always equal the portfolio value to the cent.
 * Totals above 100% get no amounts: that plan is invalid.
 */
export function computePlan(entries: readonly AllocationEntry[], valueCents: bigint | null): Plan {
  const status = allocationStatus(entries);
  const total = totalBp(entries);
  const unallocatedBp = Math.max(0, FULL_BP - total);
  if (valueCents === null || valueCents <= BigInt(0) || status === "over") {
    return {
      lines: entries.map((e) => ({ productId: e.productId, bp: e.bp, cents: null })),
      status,
      totalBp: total,
      unallocatedBp,
      allocatedCents: null,
      unallocatedCents: null,
      valueCents: valueCents !== null && valueCents > BigInt(0) ? valueCents : null,
    };
  }
  const weights = [...entries.map((e) => BigInt(e.bp)), BigInt(unallocatedBp)];
  // Explicit weights always sum to 10,000 here, so distribute never falls back to an equal split.
  const parts = distribute(weights, valueCents);
  const lines = entries.map((e, i) => ({ productId: e.productId, bp: e.bp, cents: parts[i] }));
  const unallocatedCents = parts[parts.length - 1];
  return {
    lines,
    status,
    totalBp: total,
    unallocatedBp,
    allocatedCents: valueCents - unallocatedCents,
    unallocatedCents,
    valueCents,
  };
}
