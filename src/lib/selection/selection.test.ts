import { describe, expect, it } from "vitest";
import {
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
