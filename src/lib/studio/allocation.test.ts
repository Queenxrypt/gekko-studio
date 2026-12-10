import { describe, expect, it } from "vitest";
import {
  addEntries,
  allocationStatus,
  changeMode,
  computePlan,
  distribute,
  EMPTY_SCENARIO,
  excludeFromScenario,
  reconcileScenario,
  removeEntries,
  scaleAndSwitchToProportional,
  scaleTo100,
  setShare,
  setShareManual,
  setShareProportional,
  splitEqually,
  totalBp,
  type AllocationEntry,
  type Scenario,
} from "./allocation";

const e = (productId: string, bp: number): AllocationEntry => ({ productId, bp });
const bps = (entries: readonly AllocationEntry[]) => entries.map((x) => x.bp);
const scenario = (mode: Scenario["mode"], entries: AllocationEntry[], excluded: string[] = []): Scenario => ({
  mode,
  entries,
  excluded,
});

describe("distribute (largest remainder)", () => {
  it("always sums to the total exactly", () => {
    for (const total of [BigInt(0), BigInt(1), BigInt(7), BigInt(99), BigInt(10_000), BigInt(123_456_789)]) {
      for (const weights of [[BigInt(1)], [BigInt(1), BigInt(1), BigInt(1)], [BigInt(3), BigInt(3), BigInt(3)], [BigInt(1), BigInt(2), BigInt(3), BigInt(4)], [BigInt(0), BigInt(5), BigInt(0)], [BigInt(10_000), BigInt(0)]]) {
        const parts = distribute(weights, total);
        expect(parts.reduce((a, b) => a + b, BigInt(0))).toBe(total);
        expect(parts.every((p) => p >= BigInt(0))).toBe(true);
      }
    }
  });

  it("gives the remainder to the earliest positions on ties (deterministic)", () => {
    expect(distribute([BigInt(1), BigInt(1), BigInt(1)], BigInt(10_000))).toEqual([BigInt(3334), BigInt(3333), BigInt(3333)]);
    expect(distribute([BigInt(1), BigInt(1), BigInt(1)], BigInt(2))).toEqual([BigInt(1), BigInt(1), BigInt(0)]);
  });

  it("splits equally when every weight is zero", () => {
    expect(distribute([BigInt(0), BigInt(0)], BigInt(101))).toEqual([BigInt(51), BigInt(50)]);
  });

  it("is exact for large money values (no floating point)", () => {
    // $1,000,000,000 split three ways: floats would lose cents here.
    const parts = distribute([BigInt(3333), BigInt(3333), BigInt(3334)], BigInt(100_000_000_000));
    expect(parts).toEqual([BigInt(33_330_000_000), BigInt(33_330_000_000), BigInt(33_340_000_000)]);
  });

  it("rejects negative inputs", () => {
    expect(() => distribute([BigInt(1)], -BigInt(1))).toThrow(RangeError);
    expect(() => distribute([-BigInt(1), BigInt(2)], BigInt(10))).toThrow(RangeError);
  });
});

describe("equal split and scaling", () => {
  it("splits 100% equally with the remainder first", () => {
    expect(bps(splitEqually([e("a", 0), e("b", 0), e("c", 0)]))).toEqual([3334, 3333, 3333]);
    expect(bps(splitEqually([e("a", 0)]))).toEqual([10_000]);
  });

  it("scales any total to exactly 100% keeping proportions", () => {
    expect(bps(scaleTo100([e("a", 3000), e("b", 1000)]))).toEqual([7500, 2500]);
    expect(bps(scaleTo100([e("a", 0), e("b", 0)]))).toEqual([5000, 5000]);
    expect(totalBp(scaleTo100([e("a", 1), e("b", 1), e("c", 1)]))).toBe(10_000);
  });
});

describe("proportional editing", () => {
  const base = [e("a", 5000), e("b", 3000), e("c", 2000)];

  it("redistributes the rest in proportion to the other shares", () => {
    const { entries, outcome } = setShareProportional(base, "a", 6000);
    expect(outcome.kind).toBe("applied");
    expect(bps(entries)).toEqual([6000, 2400, 1600]);
    expect(totalBp(entries)).toBe(10_000);
  });

  it("keeps the total at exactly 100% for every possible value", () => {
    for (let bp = 0; bp <= 10_000; bp += 37) {
      expect(totalBp(setShareProportional(base, "b", bp).entries)).toBe(10_000);
    }
  });

  it("restores the others' proportions when computed from the gesture's start", () => {
    // Drag a to 100% (others reach 0%), then back to 50% within the same gesture.
    const atMax = setShareProportional(base, "a", 10_000).entries;
    expect(bps(atMax)).toEqual([10_000, 0, 0]);
    const back = setShareProportional(base, "a", 5000).entries;
    expect(bps(back)).toEqual([5000, 3000, 2000]);
  });

  it("splits the rest equally when every other product is at 0%", () => {
    const { entries } = setShareProportional([e("a", 10_000), e("b", 0), e("c", 0)], "a", 4000);
    expect(bps(entries)).toEqual([4000, 3000, 3000]);
  });

  it("clamps requests outside 0–100%", () => {
    expect(bps(setShareProportional(base, "a", 12_000).entries)).toEqual([10_000, 0, 0]);
    expect(bps(setShareProportional(base, "a", -50).entries)).toEqual([0, 6000, 4000]);
  });

  it("keeps a single product at 100%", () => {
    const { entries, outcome } = setShareProportional([e("a", 10_000)], "a", 4000);
    expect(outcome.kind).toBe("single-product");
    expect(bps(entries)).toEqual([10_000]);
  });

  it("refuses to rescale a plan that does not total 100%", () => {
    const { entries, outcome } = setShareProportional([e("a", 3000), e("b", 3000)], "a", 5000);
    expect(outcome.kind).toBe("needs-100");
    expect(bps(entries)).toEqual([3000, 3000]);
  });

  it("reports an unknown product without changing anything", () => {
    expect(setShareProportional(base, "zzz", 10).outcome.kind).toBe("unknown-product");
  });
});

describe("manual editing", () => {
  it("changes only the edited share", () => {
    const { entries, outcome } = setShareManual([e("a", 2000), e("b", 3000)], "a", 4000);
    expect(outcome.kind).toBe("applied");
    expect(bps(entries)).toEqual([4000, 3000]);
  });

  it("caps a share at what is left of 100%, so the total never exceeds 100%", () => {
    const { entries, outcome } = setShareManual([e("a", 2000), e("b", 7000)], "a", 5000);
    expect(bps(entries)).toEqual([3000, 7000]);
    expect(outcome).toEqual({ kind: "capped", requestedBp: 5000, appliedBp: 3000 });
  });

  it("allows lowering a share below 100% and leaves the rest unallocated", () => {
    const { entries } = setShareManual([e("a", 6000), e("b", 4000)], "a", 1000);
    expect(bps(entries)).toEqual([1000, 4000]);
    expect(allocationStatus(entries)).toBe("under");
  });

  it("uses the mode of the scenario", () => {
    const s = scenario("manual", [e("a", 5000), e("b", 5000)]);
    expect(bps(setShare(s, "a", 2000).scenario.entries)).toEqual([2000, 5000]);
    expect(bps(setShare({ ...s, mode: "proportional" }, "a", 2000).scenario.entries)).toEqual([2000, 8000]);
  });
});

describe("adding and removing products", () => {
  it("starts an empty scenario with an equal split", () => {
    expect(bps(addEntries(EMPTY_SCENARIO, ["a", "b", "c"]).entries)).toEqual([3334, 3333, 3333]);
  });

  it("adds later products at 0% without changing existing shares (both modes)", () => {
    for (const mode of ["proportional", "manual"] as const) {
      const s = addEntries(scenario(mode, [e("a", 6000), e("b", 4000)]), ["c"]);
      expect(s.entries).toEqual([e("a", 6000), e("b", 4000), e("c", 0)]);
    }
  });

  it("ignores duplicates and products already present", () => {
    const s = scenario("manual", [e("a", 1000)]);
    expect(addEntries(s, ["a"])).toBe(s);
    expect(addEntries(s, ["b", "b"]).entries).toEqual([e("a", 1000), e("b", 0)]);
  });

  it("proportional removal hands the share to the rest in proportion", () => {
    const s = removeEntries(scenario("proportional", [e("a", 5000), e("b", 3000), e("c", 2000)]), new Set(["a"]));
    expect(bps(s.entries)).toEqual([6000, 4000]);
  });

  it("proportional removal splits equally when the rest are all at 0%", () => {
    const s = removeEntries(scenario("proportional", [e("a", 10_000), e("b", 0), e("c", 0)]), new Set(["a"]));
    expect(bps(s.entries)).toEqual([5000, 5000]);
  });

  it("manual removal leaves the share unallocated and never changes the others", () => {
    const s = removeEntries(scenario("manual", [e("a", 5000), e("b", 3000)]), new Set(["a"]));
    expect(s.entries).toEqual([e("b", 3000)]);
  });

  it("removing the last product leaves an empty plan", () => {
    expect(removeEntries(scenario("proportional", [e("a", 10_000)]), new Set(["a"])).entries).toEqual([]);
  });

  it("excluding keeps the product out of the scenario until included again", () => {
    const s = excludeFromScenario(scenario("proportional", [e("a", 5000), e("b", 5000)]), "a");
    expect(s.entries).toEqual([e("b", 10_000)]);
    expect(s.excluded).toEqual(["a"]);
    // Reconciling with Studio does not bring it back...
    expect(reconcileScenario(s, ["a", "b"]).entries).toEqual([e("b", 10_000)]);
    // ...but including it again does, at 0%.
    const included = addEntries(s, ["a"]);
    expect(included.entries).toEqual([e("b", 10_000), e("a", 0)]);
    expect(included.excluded).toEqual([]);
  });
});

describe("reconcileScenario", () => {
  it("returns the same object when nothing changed", () => {
    const s = scenario("proportional", [e("a", 10_000)]);
    expect(reconcileScenario(s, ["a"])).toBe(s);
  });

  it("drops products no longer in Studio and adds new ones", () => {
    const s = reconcileScenario(scenario("proportional", [e("a", 5000), e("b", 5000)]), ["b", "c"]);
    expect(s.entries).toEqual([e("b", 10_000), e("c", 0)]);
  });

  it("forgets exclusions of products removed from Studio", () => {
    const s = reconcileScenario(scenario("manual", [e("b", 1000)], ["a"]), ["b"]);
    expect(s.excluded).toEqual([]);
  });

  it("fills an empty scenario equally from Studio", () => {
    expect(bps(reconcileScenario(EMPTY_SCENARIO, ["a", "b"]).entries)).toEqual([5000, 5000]);
  });
});

describe("mode changes", () => {
  it("switches to manual without changing shares", () => {
    const s = scenario("proportional", [e("a", 7000), e("b", 3000)]);
    const result = changeMode(s, "manual");
    expect(result.kind).toBe("switched");
    if (result.kind === "switched") expect(result.scenario.entries).toEqual(s.entries);
  });

  it("asks before switching to proportional when the total is not 100%", () => {
    const s = scenario("manual", [e("a", 3000), e("b", 3000)]);
    expect(changeMode(s, "proportional")).toEqual({ kind: "needs-100", totalBp: 6000 });
    const scaled = scaleAndSwitchToProportional(s);
    expect(scaled.mode).toBe("proportional");
    expect(bps(scaled.entries)).toEqual([5000, 5000]);
  });

  it("switches to proportional directly at exactly 100% or with no products", () => {
    expect(changeMode(scenario("manual", [e("a", 10_000)]), "proportional").kind).toBe("switched");
    expect(changeMode({ ...EMPTY_SCENARIO, mode: "manual" }, "proportional").kind).toBe("switched");
  });
});

describe("computePlan", () => {
  it("reports below, exactly and above 100%", () => {
    expect(allocationStatus([])).toBe("empty");
    expect(allocationStatus([e("a", 9999)])).toBe("under");
    expect(allocationStatus([e("a", 10_000)])).toBe("exact");
    expect(allocationStatus([e("a", 6000), e("b", 6000)])).toBe("over");
  });

  it("amounts and the unallocated part always reconcile to the value, to the cent", () => {
    const cases: [AllocationEntry[], bigint][] = [
      [[e("a", 3334), e("b", 3333), e("c", 3333)], BigInt(100_000)],
      [[e("a", 3334), e("b", 3333), e("c", 3333)], BigInt(1)],
      [[e("a", 1234), e("b", 4321)], BigInt(99_999)],
      [[e("a", 0), e("b", 0)], BigInt(5_000)],
      [[e("a", 10_000)], BigInt(100_000_000_000)],
    ];
    for (const [entries, value] of cases) {
      const plan = computePlan(entries, value);
      const sum = plan.lines.reduce((s, l) => s + (l.cents ?? BigInt(0)), BigInt(0));
      expect(sum).toBe(plan.allocatedCents);
      expect(sum + (plan.unallocatedCents ?? BigInt(0))).toBe(value);
    }
  });

  it("recalculates amounts when the value changes", () => {
    const entries = [e("a", 2500), e("b", 7500)];
    expect(computePlan(entries, BigInt(100_000)).lines.map((l) => l.cents)).toEqual([BigInt(25_000), BigInt(75_000)]);
    expect(computePlan(entries, BigInt(400_000)).lines.map((l) => l.cents)).toEqual([BigInt(100_000), BigInt(300_000)]);
  });

  it("shows the unallocated remainder below 100%", () => {
    const plan = computePlan([e("a", 6000)], BigInt(100_000));
    expect(plan.unallocatedBp).toBe(4000);
    expect(plan.unallocatedCents).toBe(BigInt(40_000));
    expect(plan.allocatedCents).toBe(BigInt(60_000));
  });

  it("gives no amounts above 100% or without a valid value", () => {
    const over = computePlan([e("a", 6000), e("b", 6000)], BigInt(100_000));
    expect(over.lines.every((l) => l.cents === null)).toBe(true);
    expect(over.allocatedCents).toBeNull();
    const noValue = computePlan([e("a", 10_000)], null);
    expect(noValue.lines[0].cents).toBeNull();
    expect(noValue.valueCents).toBeNull();
  });
});
