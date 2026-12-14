import { describe, expect, it } from "vitest";
import { freshness, ORDER_TTL_MS } from "./swap-input";
import { describeExecuteCode, describeOrderBuildError, JupiterParseError, parseExecuteResponse, parseJupiterOrder, readJupiterError } from "./jupiter";
import { JUP_ERROR_SOL_AAPLON, JUP_QUOTE_SOL_AAPLX, JUP_QUOTE_USDC_AAPLX_RFQ, JUP_QUOTE_USDC_SECURITIZE } from "./test-fixtures";

const clone = <T,>(v: T): Record<string, unknown> => JSON.parse(JSON.stringify(v));

describe("parseJupiterOrder (real /order quote responses)", () => {
  it("normalises an aggregator quote, keeping raw amounts as strings", () => {
    const o = parseJupiterOrder(JUP_QUOTE_SOL_AAPLX);
    expect(o.inAmount).toBe("100000000");
    expect(o.outAmount).toBe("1739536");
    expect(o.otherAmountThreshold).toBe("1739536");
    expect(o.priceImpactPct).toBeCloseTo(-0.14564135278340778);
    expect(o.router).toBe("metis");
    expect(o.route.map((s) => s.label)).toEqual(["Obsidian", "Whirlpool"]);
    expect(o.feeBps).toBe(10);
    expect(o.transaction).toBeNull();
    expect(o.buildError).toBeNull();
  });

  it("normalises an RFQ (JupiterZ) quote", () => {
    const o = parseJupiterOrder(JUP_QUOTE_USDC_AAPLX_RFQ);
    expect(o.router).toBe("jupiterz");
    expect(o.gasless).toBe(true);
    expect(o.route).toHaveLength(1);
  });

  it("keeps a nonsensical -100% price impact visible for the order-quality check", () => {
    expect(parseJupiterOrder(JUP_QUOTE_USDC_SECURITIZE).priceImpactPct).toBe(-100);
  });

  it("reports an empty transaction with a taker as a build error, not a transaction", () => {
    const body = { ...clone(JUP_QUOTE_SOL_AAPLX), transaction: "", errorCode: 2, errorMessage: "Insufficient SOL" };
    const o = parseJupiterOrder(body);
    expect(o.transaction).toBeNull();
    expect(o.buildError).toEqual({ code: 2, message: "Insufficient SOL" });
    expect(describeOrderBuildError("metis", 2)).toMatch(/SOL to pay the network fee/);
    expect(describeOrderBuildError("jupiterz", 2)).toMatch(/token account/);
  });

  it.each([
    ["outAmount", 1739536],
    ["outAmount", "1.5"],
    ["inAmount", "-1"],
    ["requestId", ""],
    ["routePlan", null],
    ["slippageBps", 20000],
    ["signatureFeeLamports", -5],
    ["transaction", 42],
  ])("rejects a bad %s", (key, value) => {
    expect(() => parseJupiterOrder({ ...clone(JUP_QUOTE_SOL_AAPLX), [key]: value })).toThrow(JupiterParseError);
  });

  it("reads Jupiter's error text for an unsupported pair", () => {
    expect(readJupiterError(JUP_ERROR_SOL_AAPLON)).toBe("Only USDC is available for swapping with Ondo tokens");
    expect(() => parseJupiterOrder(JUP_ERROR_SOL_AAPLON)).toThrow(JupiterParseError);
  });
});

describe("parseExecuteResponse", () => {
  it("returns success only with a signature", () => {
    expect(parseExecuteResponse({ status: "Success", signature: "5x".padEnd(88, "A"), slot: "123", code: 0, totalOutputAmount: "1746150" })).toMatchObject({
      status: "success",
      totalOutputAmount: "1746150",
    });
    expect(() => parseExecuteResponse({ status: "Success" })).toThrow(JupiterParseError);
  });

  it("maps documented failure codes to plain language", () => {
    expect(parseExecuteResponse({ status: "Failed", code: -1005, error: "expired", signature: "sig" })).toEqual({
      status: "failed",
      signature: "sig",
      code: -1005,
      message: "The order expired before it landed. Get a fresh order.",
    });
    expect(describeExecuteCode(-1, null)).toMatch(/expired or was not found/);
    expect(describeExecuteCode(-2004, null)).toMatch(/rejected/);
    expect(describeExecuteCode(999, "weird")).toBe("Jupiter reported: weird");
  });
});

describe("market maker expiry", () => {
  const parse = (expireAt: unknown) => parseJupiterOrder({ ...JUP_QUOTE_SOL_AAPLX, expireAt }).expireAt;

  it("reads Unix seconds in text, as live orders send it, and the order really expires then", () => {
    const at = 1_797_264_302;
    expect(parse(String(at))).toBe(new Date(at * 1000).toISOString());
    const received = (at - 5) * 1000;
    expect(freshness(received, received + 4_999, ORDER_TTL_MS, parse(String(at))).state).toBe("fresh");
    expect(freshness(received, received + 5_000, ORDER_TTL_MS, parse(String(at))).state).toBe("expired");
  });

  it("treats an unreadable expiry as expired and a missing one as none", () => {
    expect(freshness(0, 1, ORDER_TTL_MS, parse("soon")).state).toBe("expired");
    expect(parse(undefined)).toBeNull();
  });
});
