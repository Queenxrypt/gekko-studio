import { describe, expect, it } from "vitest";
import {
  bpToInput,
  formatBp,
  formatBpDelta,
  formatCents,
  parsePercentInput,
  parseUsdInput,
} from "./units";

describe("parseUsdInput", () => {
  it.each([
    ["1000", BigInt(100_000)],
    ["1,000", BigInt(100_000)],
    ["$1,000.50", BigInt(100_050)],
    ["  2500.5 ", BigInt(250_050)],
    ["0.01", BigInt(1)],
    ["12.", BigInt(1_200)],
    ["1,234,567.89", BigInt(123_456_789)],
    ["1000000000", BigInt(100_000_000_000)],
  ])("parses %j exactly", (input, cents) => {
    expect(parseUsdInput(input)).toEqual({ ok: true, value: cents });
  });

  it.each([
    ["", "Enter an amount"],
    ["   ", "Enter an amount"],
    ["0", "above $0"],
    ["0.00", "above $0"],
    ["-5", "negative"],
    ["−5", "negative"],
    ["$-5", "negative"],
    ["-$5", "negative"],
    ["abc", "Enter a number"],
    ["1e5", "Enter a number"],
    ["12.345", "2 decimal places"],
    ["1,00", "Enter a number"],
    ["1.2.3", "Enter a number"],
    ["1000000000.01", "up to $1,000,000,000"],
    ["Infinity", "Enter a number"],
    ["NaN", "Enter a number"],
  ])("rejects %j with a reason", (input, reason) => {
    const result = parseUsdInput(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain(reason);
  });

  it("does not use floating point: 0.1 + 0.2 style inputs stay exact", () => {
    expect(parseUsdInput("0.29")).toEqual({ ok: true, value: BigInt(29) });
    expect(parseUsdInput("4.35")).toEqual({ ok: true, value: BigInt(435) });
  });
});

describe("parsePercentInput", () => {
  it.each([
    ["0", 0],
    ["12.5", 1250],
    ["12.5%", 1250],
    ["33.33", 3333],
    ["100", 10_000],
    ["100.00", 10_000],
    [" 7 % ", 700],
  ])("parses %j to basis points", (input, bp) => {
    expect(parsePercentInput(input)).toEqual({ ok: true, value: bp });
  });

  it.each([
    ["", "Enter a percentage"],
    ["-1", "negative"],
    ["100.01", "above 100%"],
    ["150", "above 100%"],
    ["1000", "0 to 100"],
    ["12.345", "2 decimal places"],
    ["ten", "0 to 100"],
  ])("rejects %j", (input, reason) => {
    const result = parsePercentInput(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain(reason);
  });
});

describe("formatting", () => {
  it("formats cents exactly, including very large values", () => {
    expect(formatCents(BigInt(0))).toBe("$0.00");
    expect(formatCents(BigInt(5))).toBe("$0.05");
    expect(formatCents(BigInt(123_456_789))).toBe("$1,234,567.89");
    expect(formatCents(BigInt(100_000_000_000))).toBe("$1,000,000,000.00");
    expect(formatCents(-BigInt(150))).toBe("−$1.50");
  });

  it("formats basis points as percentages without trailing zeros", () => {
    expect(formatBp(10_000)).toBe("100%");
    expect(formatBp(3333)).toBe("33.33%");
    expect(formatBp(1250)).toBe("12.5%");
    expect(formatBp(5)).toBe("0.05%");
    expect(formatBp(0)).toBe("0%");
    expect(bpToInput(1250)).toBe("12.5");
  });

  it("formats changes in percentage points", () => {
    expect(formatBpDelta(0)).toBe("No change");
    expect(formatBpDelta(1250)).toBe("+12.5 pts");
    expect(formatBpDelta(-333)).toBe("−3.33 pts");
  });
});
