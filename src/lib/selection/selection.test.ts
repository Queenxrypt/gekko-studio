import { describe, expect, it } from "vitest";
import {
  addToCompare,
  COMPARE_LIMIT_PER_ASSET,
  compareIdsForAsset,
  countUnknownIds,
  EMPTY_SELECTION,
  isSelected,
  parseSelection,
  removeFromSelection,
  toggleSelection,
} from "./selection";

const known = new Set(["a", "b", "c"]);

describe("parseSelection", () => {
  it("returns an empty selection for missing or malformed data", () => {
    for (const raw of [null, "", "not json", "null", "42", '"x"']) {
      expect(parseSelection(raw, known)).toEqual(EMPTY_SELECTION);
    }
  });

  it("drops unknown ids, non-strings and duplicates", () => {
    const raw = JSON.stringify({
      compare: ["a", "zzz", 7, "a", "b"],
      studio: "c",
    });
    expect(parseSelection(raw, known)).toEqual({ compare: ["a", "b"], studio: [] });
  });
});

describe("toggleSelection", () => {
  it("adds then removes an id from one list only", () => {
    const added = toggleSelection(EMPTY_SELECTION, "compare", "a");
    expect(added).toEqual({ compare: ["a"], studio: [] });
    expect(isSelected(added, "compare", "a")).toBe(true);
    expect(isSelected(added, "studio", "a")).toBe(false);
    expect(toggleSelection(added, "compare", "a")).toEqual({
      compare: [],
      studio: [],
    });
  });

  it("does not mutate the input", () => {
    const before = { compare: ["a"], studio: [] };
    toggleSelection(before, "compare", "b");
    expect(before).toEqual({ compare: ["a"], studio: [] });
  });
});

describe("removeFromSelection", () => {
  it("removes an id and ignores absent ids", () => {
    const sel = { compare: ["a", "b"], studio: ["a"] };
    expect(removeFromSelection(sel, "compare", "a")).toEqual({
      compare: ["b"],
      studio: ["a"],
    });
    expect(removeFromSelection(sel, "studio", "zzz")).toEqual(sel);
  });
});

describe("Compare: per-asset picks with a limit of four", () => {
  // Synthetic catalogue: asset ids are arbitrary, so nothing depends on real assets.
  const assetOf: Record<string, string> = {
    a1: "alpha", a2: "alpha", a3: "alpha", a4: "alpha", a5: "alpha",
    b1: "beta", b2: "beta",
  };
  const lookup = (id: string) => assetOf[id];
  const addAll = (ids: string[], start = EMPTY_SELECTION) =>
    ids.reduce((sel, id) => addToCompare(sel, id, lookup).selection, start);

  it("adds a product", () => {
    expect(addToCompare(EMPTY_SELECTION, "a1", lookup)).toEqual({
      selection: { compare: ["a1"], studio: [] },
      outcome: "added",
    });
  });

  it("prevents duplicates", () => {
    const sel = addAll(["a1"]);
    const again = addToCompare(sel, "a1", lookup);
    expect(again.outcome).toBe("already-added");
    expect(again.selection).toBe(sel);
  });

  it("allows four products per asset and refuses a fifth", () => {
    const four = addAll(["a1", "a2", "a3", "a4"]);
    expect(four.compare).toEqual(["a1", "a2", "a3", "a4"]);
    const fifth = addToCompare(four, "a5", lookup);
    expect(fifth.outcome).toBe("limit-reached");
    expect(fifth.selection).toBe(four);
    expect(COMPARE_LIMIT_PER_ASSET).toBe(4);
  });

  it("applies the limit per asset, so other assets are unaffected", () => {
    const sel = addAll(["a1", "a2", "a3", "a4", "b1"]);
    expect(compareIdsForAsset(sel, "beta", lookup)).toEqual(["b1"]);
    expect(compareIdsForAsset(sel, "alpha", lookup)).toEqual(["a1", "a2", "a3", "a4"]);
  });

  it("frees a slot when a product is removed, allowing replacement", () => {
    const four = addAll(["a1", "a2", "a3", "a4"]);
    const freed = removeFromSelection(four, "compare", "a2");
    const replaced = addToCompare(freed, "a5", lookup);
    expect(replaced.outcome).toBe("added");
    expect(compareIdsForAsset(replaced.selection, "alpha", lookup)).toEqual(["a1", "a3", "a4", "a5"]);
  });

  it("keeps each asset's picks when working on another asset", () => {
    const sel = addAll(["a1", "a2", "b1"]);
    const afterBeta = removeFromSelection(addAll(["b2"], sel), "compare", "b1");
    expect(compareIdsForAsset(afterBeta, "alpha", lookup)).toEqual(["a1", "a2"]);
  });

  it("refuses products that are not in the catalogue", () => {
    expect(addToCompare(EMPTY_SELECTION, "gone", lookup).outcome).toBe("unknown-product");
  });

  it("hands a product to Studio without changing Compare", () => {
    const sel = addAll(["a1", "a2"]);
    const withStudio = toggleSelection(sel, "studio", "a1");
    expect(withStudio.compare).toEqual(["a1", "a2"]);
    expect(withStudio.studio).toEqual(["a1"]);
  });
});

describe("countUnknownIds", () => {
  const known = new Set(["a", "b"]);
  it("counts stored ids that are no longer in the catalogue, once each", () => {
    expect(countUnknownIds(JSON.stringify({ compare: ["a", "x", "y"], studio: ["x", "b"] }), known)).toBe(2);
  });
  it("is 0 for empty or malformed storage", () => {
    expect(countUnknownIds(null, known)).toBe(0);
    expect(countUnknownIds("{oops", known)).toBe(0);
    expect(countUnknownIds(JSON.stringify({ compare: ["a"] }), known)).toBe(0);
  });
});
