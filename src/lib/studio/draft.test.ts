import { describe, expect, it } from "vitest";
import { EMPTY_SCENARIO } from "./allocation";
import {
  copyScenario,
  DEFAULT_DRAFT,
  parseStudioDraft,
  reconcileDraft,
  serializeStudioDraft,
  updateScenario,
  type StudioDraft,
} from "./draft";

const known = new Set(["a", "b", "c"]);

const sample: StudioDraft = {
  valueInput: "2,500.50",
  active: "b",
  scenarios: {
    a: { mode: "proportional", entries: [{ productId: "a", bp: 6000 }, { productId: "b", bp: 4000 }], excluded: [] },
    b: { mode: "manual", entries: [{ productId: "a", bp: 2500 }], excluded: ["b"] },
  },
};

describe("draft persistence", () => {
  it("round-trips through storage unchanged", () => {
    expect(parseStudioDraft(serializeStudioDraft(sample), known)).toEqual(sample);
  });

  it("falls back to the default for missing, malformed or unversioned data", () => {
    for (const raw of [null, "", "not json", "null", "[]", "42", JSON.stringify({ v: 2 }), JSON.stringify({ valueInput: "5" })]) {
      expect(parseStudioDraft(raw, known)).toEqual(DEFAULT_DRAFT);
    }
  });

  it("drops unknown products, duplicates and out-of-range or fractional shares", () => {
    const raw = JSON.stringify({
      v: 1,
      valueInput: "100",
      active: "a",
      scenarios: {
        a: {
          mode: "manual",
          entries: [
            { productId: "a", bp: 1000 },
            { productId: "a", bp: 2000 },
            { productId: "zzz", bp: 1000 },
            { productId: "b", bp: -5 },
            { productId: "c", bp: 12.5 },
            { productId: "c", bp: 20_000 },
            "junk",
          ],
          excluded: ["a", "zzz", 7, "b"],
        },
      },
    });
    const draft = parseStudioDraft(raw, known);
    expect(draft.scenarios.a.entries).toEqual([{ productId: "a", bp: 1000 }]);
    // "a" is included, so it cannot also be excluded.
    expect(draft.scenarios.a.excluded).toEqual(["b"]);
    expect(draft.scenarios.b).toEqual(EMPTY_SCENARIO);
  });

  it("opens a saved proportional plan that does not total 100% in manual mode, unchanged", () => {
    const raw = JSON.stringify({
      v: 1,
      valueInput: "100",
      active: "a",
      scenarios: { a: { mode: "proportional", entries: [{ productId: "a", bp: 3000 }], excluded: [] } },
    });
    const a = parseStudioDraft(raw, known).scenarios.a;
    expect(a.mode).toBe("manual");
    expect(a.entries).toEqual([{ productId: "a", bp: 3000 }]);
  });

  it("keeps a saved total above 100% so it is shown as invalid, not rescaled", () => {
    const raw = JSON.stringify({
      v: 1,
      valueInput: "100",
      active: "a",
      scenarios: { a: { mode: "manual", entries: [{ productId: "a", bp: 8000 }, { productId: "b", bp: 8000 }] } },
    });
    expect(parseStudioDraft(raw, known).scenarios.a.entries.map((e) => e.bp)).toEqual([8000, 8000]);
  });

  it("keeps an invalid typed value so the error can be explained, but caps its length", () => {
    const keep = JSON.stringify({ v: 1, valueInput: "-5", active: "a", scenarios: {} });
    expect(parseStudioDraft(keep, known).valueInput).toBe("-5");
    const tooLong = JSON.stringify({ v: 1, valueInput: "9".repeat(500), active: "a", scenarios: {} });
    expect(parseStudioDraft(tooLong, known).valueInput).toBe(DEFAULT_DRAFT.valueInput);
  });
});

describe("draft updates", () => {
  it("reconciles both scenarios with the products in Studio", () => {
    const draft = reconcileDraft(DEFAULT_DRAFT, ["a", "b"]);
    expect(draft.scenarios.a.entries).toEqual([{ productId: "a", bp: 5000 }, { productId: "b", bp: 5000 }]);
    expect(draft.scenarios.b.entries).toEqual(draft.scenarios.a.entries);
    expect(reconcileDraft(draft, ["a", "b"])).toBe(draft);
  });

  it("lets the two scenarios hold different products", () => {
    const draft = reconcileDraft(sample, ["a", "b", "c"]);
    expect(draft.scenarios.a.entries.map((e) => e.productId)).toEqual(["a", "b", "c"]);
    expect(draft.scenarios.b.entries.map((e) => e.productId)).toEqual(["a", "c"]);
  });

  it("editing one scenario never changes the other", () => {
    const next = updateScenario(sample, "a", { ...sample.scenarios.a, mode: "manual" });
    expect(next.scenarios.b).toBe(sample.scenarios.b);
  });

  it("copies a scenario as an independent copy", () => {
    const copied = copyScenario(sample, "a", "b");
    expect(copied.scenarios.b).toEqual(sample.scenarios.a);
    expect(copied.scenarios.b.entries).not.toBe(sample.scenarios.a.entries);
    expect(copyScenario(sample, "a", "a")).toBe(sample);
  });
});
