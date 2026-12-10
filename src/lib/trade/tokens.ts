/**
 * Input tokens offered in Trade. Route support is never assumed: each pair is
 * only usable when a live Jupiter quote for it succeeds (Ondo products, for
 * example, were quoted for USDC only on December 10, 2026).
 */

export type InputTokenId = "sol" | "usdc";

export interface InputToken {
  id: InputTokenId;
  symbol: string;
  name: string;
  /** Mint sent to Jupiter. SOL uses the wrapped SOL mint (PRODUCT_SPEC.md §9.1). */
  mint: string;
  decimals: number;
  /** Native SOL is held as lamports, not in a token account. */
  native: boolean;
}

export const WRAPPED_SOL_MINT = "So11111111111111111111111111111111111111112";
/** Circle's USDC mint on Solana mainnet (classic SPL Token program, 6 decimals). */
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

export const INPUT_TOKENS: Readonly<Record<InputTokenId, InputToken>> = {
  sol: { id: "sol", symbol: "SOL", name: "Solana", mint: WRAPPED_SOL_MINT, decimals: 9, native: true },
  usdc: { id: "usdc", symbol: "USDC", name: "USD Coin", mint: USDC_MINT, decimals: 6, native: false },
};

export function isInputTokenId(value: unknown): value is InputTokenId {
  return value === "sol" || value === "usdc";
}

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** Shape check for a base58 Solana address. Does not prove the account exists. */
export function isSolanaAddress(value: unknown): value is string {
  return typeof value === "string" && BASE58.test(value);
}
