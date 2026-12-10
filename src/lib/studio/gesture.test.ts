import { describe, expect, it } from "vitest";
import { setShareProportional, type AllocationEntry } from "./allocation";
import { gestureBase, sameEntries, type Gesture } from "./gesture";

const plan: AllocationEntry[] = [
  { productId: "a", bp: 4000 },
  { productId: "b", bp: 2000 },
  { productId: "c", bp: 2000 },
  { productId: "d", bp: 2000 },
];

/** Simulate slider moves the way the editor does. */
function drag(start: readonly AllocationEntry[], productId: string, values: number[], scenario = "a") {
  let current = start;
  let gesture: Gesture | null = null;
  for (const v of values) {
    const base = gestureBase(gesture, scenario, productId, current);
    current = setShareProportional(base, productId, v).entries;
    gesture = { scenario, productId, base, last: current };
  }
  return { current, gesture };
}

describe("slider gestures", () => {
  it("dragging to 100% and back restores the other products' proportions", () => {
    const { current } = drag(plan, "b", [10_000, 7000, 2000]);
    expect(current).toEqual(plan);
  });

  it("without a gesture, the same moves lose the proportions (why gestures exist)", () => {
    let current: readonly AllocationEntry[] = plan;
    for (const v of [10_000, 2000]) current = setShareProportional(current, "b", v).entries;
    expect(current.map((e) => e.bp)).toEqual([2667, 2000, 2667, 2666]);
  });

  it("a new gesture starts when another product is moved", () => {
    const first = drag(plan, "b", [10_000]);
    const base = gestureBase(first.gesture, "a", "c", first.current);
    expect(base).toBe(first.current);
  });

  it("a new gesture starts when the plan changed in between (typed edit, removal, other tab)", () => {
    const first = drag(plan, "b", [5000]);
    const changedElsewhere = first.current.map((e) => (e.productId === "a" ? { ...e, bp: e.bp - 1 } : e));
    expect(gestureBase(first.gesture, "a", "b", changedElsewhere)).toBe(changedElsewhere);
  });

  it("a new gesture starts in the other scenario", () => {
    const first = drag(plan, "b", [5000]);
    expect(gestureBase(first.gesture, "b", "b", first.current)).toBe(first.current);
  });

  it("compares plans by product and share", () => {
    expect(sameEntries(plan, plan.map((e) => ({ ...e })))).toBe(true);
    expect(sameEntries(plan, plan.slice(1))).toBe(false);
  });
});
