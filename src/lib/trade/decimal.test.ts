import { describe, expect, it } from "vitest";
import { formatRaw, isRawAmount, parseDecimalToRaw, parseExactDecimal, U64_MAX } from "./decimal";

describe("parseDecimalToRaw", () => {
  it("converts SOL (9 decimals) and USDC (6 decimals) exactly", () => {
    expect(parseDecimalToRaw("0.1", 9)).toEqual({ ok: true, raw: BigInt("100000000") });
    expect(parseDecimalToRaw("10", 6)).toEqual({ ok: true, raw: BigInt("10000000") });
    expect(parseDecimalToRaw("1,234.5", 6)).toEqual({ ok: true, raw: BigInt("1234500000") });
    expect(parseDecimalToRaw(".5", 6)).toEqual({ ok: true, raw: BigInt("500000") });
    expect(parseDecimalToRaw("0.000000001", 9)).toEqual({ ok: true, raw: BigInt(1) });
  });

  it("does not lose precision where floats would (0.1 + 0.2 style inputs)", () => {
    expect(parseDecimalToRaw("0.3", 9)).toEqual({ ok: true, raw: BigInt("300000000") });
    expect(parseDecimalToRaw("9007199254.740993", 6)).toEqual({ ok: true, raw: BigInt("9007199254740993") });
  });

  it.each([
    ["", "empty"],
    ["   ", "empty"],
    ["-1", "negative"],
    ["−1", "negative"],
    ["0", "zero"],
    ["0.000", "zero"],
    ["abc", "malformed"],
    ["1.2.3", "malformed"],
    ["1e5", "malformed"],
    ["12,34", "malformed"],
    [".", "malformed"],
    ["1.0000001", "too-many-decimals"],
    ["18446744073709.551616", "too-large"],
  ])("rejects %j as %s", (input, error) => {
    expect(parseDecimalToRaw(input, 6)).toEqual({ ok: false, error });
  });

  it("accepts exactly the u64 maximum", () => {
    expect(parseDecimalToRaw("18446744073709.551615", 6)).toEqual({ ok: true, raw: U64_MAX });
  });
});

describe("formatRaw", () => {
  it("formats raw base units exactly with grouping and trimmed zeros", () => {
    expect(formatRaw(BigInt("100000000"), 9)).toBe("0.1");
    expect(formatRaw(BigInt("1234500000"), 6)).toBe("1,234.5");
    expect(formatRaw(BigInt(0), 6)).toBe("0");
    expect(formatRaw(BigInt(1), 9)).toBe("0.000000001");
    expect(formatRaw(BigInt(5), 0)).toBe("5");
  });
});

describe("parseExactDecimal", () => {
  it("parses decimals and exponents exactly", () => {
    expect(parseExactDecimal("1.0032690125398187")).toEqual({ digits: BigInt("10032690125398187"), scale: 16 });
    expect(parseExactDecimal("1")).toEqual({ digits: BigInt(1), scale: 0 });
    expect(parseExactDecimal("1e-7")).toEqual({ digits: BigInt(1), scale: 7 });
    expect(parseExactDecimal("2e3")).toEqual({ digits: BigInt(2000), scale: 0 });
    expect(parseExactDecimal("-1")).toBeNull();
    expect(parseExactDecimal("NaN")).toBeNull();
  });
});

describe("isRawAmount", () => {
  it("accepts only non-negative integer strings within u64", () => {
    expect(isRawAmount("1739536")).toBe(true);
    expect(isRawAmount("18446744073709551615")).toBe(true);
    expect(isRawAmount("18446744073709551616")).toBe(false);
    expect(isRawAmount("1.5")).toBe(false);
    expect(isRawAmount(1739536)).toBe(false);
    expect(isRawAmount("-1")).toBe(false);
  });
});
