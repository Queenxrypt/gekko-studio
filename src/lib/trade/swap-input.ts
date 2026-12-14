import { parseDecimalToRaw, type AmountError } from "./decimal";
import type { InputToken } from "./tokens";

/**
 * Validation of the amount a user wants to swap, in the input token's own
 * units (SOL or USDC, neither uses Scaled UI Amount).
 */

export type SwapAmountError = AmountError | "insufficient";

export type SwapAmountResult = { ok: true; raw: bigint } | { ok: false; error: SwapAmountError };

/**
 * `balanceRaw` is the wallet's verified balance in base units, or null when no
 * reliable balance is available (no wallet, or the read failed). An unknown
 * balance never blocks typing; the order step re-checks funds.
 */
export function validateSwapAmount(input: string, token: InputToken, balanceRaw: bigint | null): SwapAmountResult {
  const parsed = parseDecimalToRaw(input, token.decimals);
  if (!parsed.ok) return parsed;
  if (balanceRaw !== null && parsed.raw > balanceRaw) return { ok: false, error: "insufficient" };
  return parsed;
}

export function describeAmountError(error: SwapAmountError, token: InputToken): string {
  switch (error) {
    case "empty":
      return `Enter an amount of ${token.symbol}.`;
    case "malformed":
      return "Use digits with an optional decimal point, e.g. 12.5.";
    case "negative":
      return "The amount can’t be negative.";
    case "zero":
      return "Enter an amount greater than zero.";
    case "too-many-decimals":
      return `${token.symbol} supports up to ${token.decimals} decimal places.`;
    case "too-large":
      return "That amount is larger than any Solana token balance can be.";
    case "insufficient":
      return `That is more ${token.symbol} than your wallet holds.`;
  }
}

/**
 * How long a quote is shown as current. Jupiter documents no quote lifetime
 * (aggregator transactions expire by block height; RFQ quotes carry expireAt),
 * so Gekko Studio uses a conservative app-side limit and refreshes before it.
 */
export const QUOTE_TTL_MS = 30_000;
export const QUOTE_REFRESH_MS = 20_000;
/** A fresh order (with a transaction) must be signed within this window. */
export const ORDER_TTL_MS = 30_000;

export type Freshness = { state: "fresh"; expiresInMs: number } | { state: "expired" };

export function freshness(receivedAtMs: number, nowMs: number, ttlMs: number, expireAt: string | null = null): Freshness {
  let deadline = receivedAtMs + ttlMs;
  if (expireAt) {
    const providerDeadline = Date.parse(expireAt);
    if (!Number.isFinite(providerDeadline)) return { state: "expired" };
    deadline = Math.min(deadline, providerDeadline);
  }
  const left = deadline - nowMs;
  return left > 0 ? { state: "fresh", expiresInMs: left } : { state: "expired" };
}
