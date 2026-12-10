import type { AllocationEntry } from "./allocation";

/**
 * A slider gesture: consecutive moves of one product's slider in one
 * scenario, with nothing else changing the plan in between. Proportional
 * moves are computed from `base` (the plan when the gesture started), so the
 * other products keep their original proportions however far the slider
 * travels (see setShareProportional).
 *
 * This does not rely on focus or pointer events, which are not delivered the
 * same way by every browser, input method or assistive technology.
 */
export interface Gesture {
  readonly scenario: string;
  readonly productId: string;
  /** The plan when the gesture started. */
  readonly base: readonly AllocationEntry[];
  /** The plan this gesture last produced. */
  readonly last: readonly AllocationEntry[];
}

export function sameEntries(a: readonly AllocationEntry[], b: readonly AllocationEntry[]): boolean {
  return a.length === b.length && a.every((e, i) => e.productId === b[i].productId && e.bp === b[i].bp);
}

/**
 * The base to compute a slider move from. The gesture continues only if it
 * is the same scenario and product and the plan is still exactly what the
 * gesture last produced; otherwise a new gesture starts from the current plan.
 */
export function gestureBase(
  gesture: Gesture | null,
  scenario: string,
  productId: string,
  current: readonly AllocationEntry[],
): readonly AllocationEntry[] {
  if (gesture && gesture.scenario === scenario && gesture.productId === productId && sameEntries(gesture.last, current)) {
    return gesture.base;
  }
  return current;
}
