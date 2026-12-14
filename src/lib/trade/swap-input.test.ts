import { describe, expect, it } from "vitest";
import { describeAmountError, freshness, QUOTE_TTL_MS, validateSwapAmount } from "./swap-input";
import { INPUT_TOKENS } from "./tokens";

const SOL = INPUT_TOKENS.sol;
const USDC = INPUT_TOKENS.usdc;

describe("validateSwapAmount", () => {
  it("uses each input token's decimals", () => {
    expect(validateSwapAmount("0.1", SOL, null)).toEqual({ ok: true, raw: BigInt("100000000") });
    expect(validateSwapAmount("0.1", USDC, null)).toEqual({ ok: true, raw: BigInt("100000") });
    expect(validateSwapAmount("0.0000001", USDC, null)).toEqual({ ok: false, error: "too-many-decimals" });
    expect(validateSwapAmount("0.0000001", SOL, null)).toEqual({ ok: true, raw: BigInt(100) });
  });

  it("blocks amounts above a verified balance, and allows exactly the balance", () => {
    const balance = BigInt("2500000"); // 2.5 USDC
    expect(validateSwapAmount("2.5", USDC, balance)).toEqual({ ok: true, raw: balance });
    expect(validateSwapAmount("2.500001", USDC, balance)).toEqual({ ok: false, error: "insufficient" });
    expect(validateSwapAmount("1", SOL, BigInt(999_999_999))).toEqual({ ok: false, error: "insufficient" });
  });

  it("does not invent a balance when none is known", () => {
    expect(validateSwapAmount("1000000", USDC, null).ok).toBe(true);
  });

  it("describes errors in plain language", () => {
    expect(describeAmountError("insufficient", SOL)).toBe("That is more SOL than your wallet holds.");
    expect(describeAmountError("too-many-decimals", USDC)).toBe("USDC supports up to 6 decimal places.");
    expect(describeAmountError("zero", USDC)).toMatch(/greater than zero/);
  });
});

describe("freshness", () => {
  it("expires a quote after the app TTL", () => {
    expect(freshness(1_000, 1_000 + QUOTE_TTL_MS - 1, QUOTE_TTL_MS)).toEqual({ state: "fresh", expiresInMs: 1 });
    expect(freshness(1_000, 1_000 + QUOTE_TTL_MS, QUOTE_TTL_MS)).toEqual({ state: "expired" });
  });

  it("honours an earlier provider expiry (RFQ expireAt)", () => {
    const received = Date.parse("2026-12-10T12:00:00Z");
    const expireAt = "2026-12-10T12:00:05Z";
    expect(freshness(received, received + 6_000, QUOTE_TTL_MS, expireAt)).toEqual({ state: "expired" });
    // A deadline that exists but cannot be read must never be ignored.
    expect(freshness(received, received + 1_000, QUOTE_TTL_MS, "not a date").state).toBe("expired");
  });
});
