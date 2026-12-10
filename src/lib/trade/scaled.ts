import { formatRaw, parseExactDecimal, pow10 } from "./decimal";

/**
 * Token-2022 Scaled UI Amount (PRODUCT_SPEC.md §9.3).
 *
 * Program behaviour, from solana-program/token-2022
 * interface/src/extension/scaled_ui_amount/mod.rs (read December 10, 2026):
 * - current multiplier: `new_multiplier` when the Clock's unix_timestamp is
 *   >= new_multiplier_effective_timestamp, otherwise `multiplier`;
 * - UI amount: trunc(raw * multiplier) / 10^decimals;
 * - UI to raw: trunc(ui * 10^decimals / multiplier).
 *
 * The program computes in f64. Gekko Studio computes the same formulas
 * exactly, treating the multiplier's decimal text (as returned by the RPC's
 * jsonParsed encoding) as an exact decimal. The two can differ by at most one
 * base unit at a truncation boundary; displayed amounts are labelled as
 * estimates where that matters.
 */

export interface ScaledUiConfig {
  /** Decimal text, e.g. "1.0032690125398187". */
  multiplier: string;
  newMultiplier: string;
  /** Unix seconds. 0 means no scheduled change. */
  newMultiplierEffectiveTimestamp: number;
}

export function activeMultiplier(config: ScaledUiConfig, unixTimestamp: number): string {
  return unixTimestamp >= config.newMultiplierEffectiveTimestamp ? config.newMultiplier : config.multiplier;
}

/**
 * Seconds between `unixTimestamp` and a scheduled multiplier change, or null
 * when none is scheduled (timestamp 0 or both multipliers equal).
 */
export function secondsFromMultiplierChange(config: ScaledUiConfig, unixTimestamp: number): number | null {
  if (config.newMultiplierEffectiveTimestamp === 0) return null;
  if (config.multiplier === config.newMultiplier) return null;
  return Math.abs(unixTimestamp - config.newMultiplierEffectiveTimestamp);
}

/** Raw base units to the user-facing amount, as an exact decimal string. */
export function scaledRawToUi(raw: bigint, decimals: number, multiplier: string): string {
  const m = parseExactDecimal(multiplier);
  if (!m) throw new Error("Invalid multiplier");
  const scaledBaseUnits = (raw * m.digits) / pow10(m.scale); // trunc toward zero (raw >= 0)
  return formatRaw(scaledBaseUnits, decimals);
}

/** User-facing decimal amount (already parsed to "unscaled" raw-at-UI) back to raw base units. */
export function scaledUiRawToRaw(uiRaw: bigint, multiplier: string): bigint {
  // uiRaw = ui * 10^decimals as an integer; raw = trunc(uiRaw / multiplier).
  const m = parseExactDecimal(multiplier);
  if (!m || m.digits === BigInt(0)) throw new Error("Invalid multiplier");
  return (uiRaw * pow10(m.scale)) / m.digits;
}

/** Display a raw amount for a mint with or without the extension. */
export function rawToDisplay(raw: bigint, decimals: number, multiplier: string | null): string {
  return multiplier === null ? formatRaw(raw, decimals) : scaledRawToUi(raw, decimals, multiplier);
}
