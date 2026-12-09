import { describe, expect, it } from "vitest";
import { formatSignedPercent, formatUsd, formatUsdCompact, formatUtc } from "./format";

describe("format", () => {
  it("formats USD", () => {
    expect(formatUsd(353.8157103667677)).toBe("$353.82");
    expect(formatUsdCompact(12778342)).toBe("$12.78M");
    expect(formatUsdCompact(0)).toBe("$0");
  });

  it("formats signed percentages", () => {
    expect(formatSignedPercent(0.68297)).toBe("+0.68%");
    expect(formatSignedPercent(-1.234)).toBe("−1.23%");
    expect(formatSignedPercent(0.001)).toBe("0.00%");
  });

  it("formats timestamps in UTC regardless of the machine's time zone", () => {
    expect(formatUtc("2026-12-09T14:29:56.000Z")).toBe("9 Dec 2026, 14:29 UTC");
    expect(formatUtc("not a date")).toBe("unknown time");
  });
});
