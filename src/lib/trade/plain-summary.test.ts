import { describe, expect, it } from "vitest";
import type { CheckId, CheckOutcome, GateCheck, GateResult } from "./gate";
import { summariseGate } from "./plain-summary";

const IDS: CheckId[] = ["G1", "G2", "G3", "G4", "G5", "G6"];

function gate(outcomes: Partial<Record<CheckId, CheckOutcome>>, rest: CheckOutcome = "pass"): GateResult {
  const checks: GateCheck[] = IDS.map((id) => ({ id, name: id, outcome: outcomes[id] ?? rest, summary: "", evidence: [] }));
  const blockers = checks.filter((c) => c.outcome !== "pass");
  return { checks, blockers, purchaseAllowed: blockers.length === 0 };
}

describe("summariseGate", () => {
  it("returns nothing only when every check passed", () => {
    expect(summariseGate(gate({}))).toBeNull();
    for (const id of IDS) {
      for (const outcome of ["fail", "unresolved"] as const) {
        const summary = summariseGate(gate({ [id]: outcome }));
        expect(summary, `${id} ${outcome}`).not.toBeNull();
        expect([...summary!.problems, ...summary!.unconfirmed], `${id} ${outcome}`).toHaveLength(1);
      }
    }
  });

  it("lists every unconfirmed check, with issuer terms and eligibility first", () => {
    const summary = summariseGate(gate({}, "unresolved"));
    expect(summary?.problems).toEqual([]);
    expect(summary?.unconfirmed).toHaveLength(6);
    expect(summary?.unconfirmed[0]).toContain("whether you are allowed to buy");
  });

  it("keeps failed checks apart from unconfirmed ones", () => {
    const summary = summariseGate(gate({ G2: "fail", G3: "fail", G4: "unresolved" }));
    expect(summary?.problems).toHaveLength(2);
    expect(summary?.unconfirmed).toHaveLength(1);
  });

  it("leaves out checks that passed", () => {
    const all = summariseGate(gate({}, "unresolved"))!.unconfirmed;
    const some = summariseGate(gate({ G3: "pass" }, "unresolved"))!.unconfirmed;
    expect(all.filter((t) => !some.includes(t))).toEqual(["The token’s current state and whether your wallet could use it."]);
  });
});
