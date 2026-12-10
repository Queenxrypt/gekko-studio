import { describe, expect, it } from "vitest";
import { activeMultiplier, rawToDisplay, scaledRawToUi, scaledUiRawToRaw, secondsFromMultiplierChange } from "./scaled";

const AAPLX = { multiplier: "1.0032690125398187", newMultiplier: "1.0038023030588032", newMultiplierEffectiveTimestamp: 1794447000 };

describe("activeMultiplier", () => {
  it("uses the new multiplier from the effective timestamp onwards (>=, as the program does)", () => {
    expect(activeMultiplier(AAPLX, 1794446999)).toBe("1.0032690125398187");
    expect(activeMultiplier(AAPLX, 1794447000)).toBe("1.0038023030588032");
    expect(activeMultiplier(AAPLX, 1796866280)).toBe("1.0038023030588032");
  });

  it("uses newMultiplier when no change is scheduled (timestamp 0)", () => {
    expect(activeMultiplier({ multiplier: "1", newMultiplier: "1", newMultiplierEffectiveTimestamp: 0 }, 1796866280)).toBe("1");
  });
});

describe("scaledRawToUi", () => {
  it("matches the Token-2022 program's own test vectors", () => {
    expect(scaledRawToUi(BigInt(101), 2, "0.99")).toBe("0.99");
    expect(scaledRawToUi(BigInt(1), 10, "5")).toBe("0.0000000005");
  });

  it("converts live Jupiter outAmounts with the multiplier active at the Clock time", () => {
    // SOL -> AAPLx quote: outAmount 1739536 raw, 8 decimals.
    expect(scaledRawToUi(BigInt(1739536), 8, "1.0038023030588032")).toBe("0.0174615");
    // Plain decimal conversion would understate the user-facing amount.
    expect(rawToDisplay(BigInt(1739536), 8, null)).toBe("0.01739536");
    // USDC -> AAPLon: 9 decimals, Ondo's multiplier.
    expect(scaledRawToUi(BigInt(28575500), 9, "1.0039083015136119")).toBe("0.028687181");
  });

  it("truncates toward zero like the program", () => {
    expect(scaledRawToUi(BigInt(3), 0, "1.9")).toBe("5");
    expect(scaledRawToUi(BigInt(1), 2, "0.5")).toBe("0");
  });
});

describe("scaledUiRawToRaw", () => {
  it("inverts the conversion with truncation (program vector: 0.99 at 0.99 -> 100)", () => {
    expect(scaledUiRawToRaw(BigInt(99), "0.99")).toBe(BigInt(100));
    expect(scaledUiRawToRaw(BigInt(11), "1")).toBe(BigInt(11));
  });

  it("rejects a zero or invalid multiplier", () => {
    expect(() => scaledUiRawToRaw(BigInt(1), "0")).toThrow();
    expect(() => scaledRawToUi(BigInt(1), 2, "abc")).toThrow();
  });
});

describe("secondsFromMultiplierChange", () => {
  it("measures distance to a scheduled change and ignores unscheduled ones", () => {
    expect(secondsFromMultiplierChange(AAPLX, 1794447000 + 600)).toBe(600);
    expect(secondsFromMultiplierChange(AAPLX, 1794447000 - 60)).toBe(60);
    expect(secondsFromMultiplierChange({ ...AAPLX, newMultiplierEffectiveTimestamp: 0 }, 1)).toBeNull();
    expect(secondsFromMultiplierChange({ multiplier: "1.2", newMultiplier: "1.2", newMultiplierEffectiveTimestamp: 1000 }, 1000)).toBeNull();
  });
});
