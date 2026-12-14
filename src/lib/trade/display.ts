import type { TokenisedProduct } from "@/lib/catalogue/types";
import { formatRaw } from "./decimal";
import type { JupiterOrder } from "./jupiter";
import { rawToDisplay } from "./scaled";
import type { TokenState } from "./token-state";
import { INPUT_TOKENS, type InputToken } from "./tokens";

/** Display helpers for Trade. Display only: amounts stay raw bigint/strings in logic. */

export function mintLabel(mint: string, product: TokenisedProduct): string {
  if (mint === product.mint) return product.symbol;
  for (const token of Object.values(INPUT_TOKENS)) if (token.mint === mint) return token.symbol;
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`;
}

/**
 * The product's user-facing amount for a raw amount, applying the active
 * Scaled UI multiplier. Null when the token state (decimals, multiplier) is
 * unknown: raw units are never shown as if they were token amounts.
 */
/**
 * True when the mint has the Token-2022 transfer fee extension. Quote figures
 * are shown as Jupiter returns them and do not deduct any transfer fee.
 */
export function hasTransferFee(token: TokenState | null): boolean {
  return token?.extensions.some((e) => e.name === "transferFeeConfig") ?? false;
}

export function productAmount(raw: string, token: TokenState | null): string | null {
  if (!token) return null;
  if (token.scaledUi && token.multiplier === null) return null;
  return rawToDisplay(BigInt(raw), token.decimals, token.multiplier);
}

export function inputAmount(raw: string, token: InputToken): string {
  return formatRaw(BigInt(raw), token.decimals);
}

export function lamportsToSol(lamports: number | string): string {
  return formatRaw(BigInt(lamports), 9);
}

/** Jupiter priceImpact is in percentage points: -0.1456 -> "−0.146%". */
export function formatImpact(pct: number): string {
  const rounded = Math.round(pct * 1000) / 1000;
  if (rounded === 0) return "0.000%";
  return `${rounded < 0 ? "−" : "+"}${Math.abs(rounded).toFixed(3)}%`;
}

export function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

export function networkFeeLamports(order: JupiterOrder): number {
  return order.signatureFeeLamports + order.prioritizationFeeLamports + order.rentFeeLamports;
}

export function routeSummary(order: JupiterOrder, product: TokenisedProduct): string {
  return order.route
    .map((s) => `${s.label} (${mintLabel(s.inputMint, product)} → ${mintLabel(s.outputMint, product)}${s.percent < 100 ? `, ${s.percent}%` : ""})`)
    .join(", then ");
}

export const ROUTER_NAMES: Readonly<Record<string, string>> = {
  metis: "Jupiter’s routing engine (Metis)",
  jupiterz: "a market maker quote (JupiterZ)",
  dflow: "DFlow",
  okx: "OKX",
};
