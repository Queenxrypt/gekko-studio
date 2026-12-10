/**
 * Exact token-amount arithmetic. Raw amounts are bigint base units; display
 * amounts are decimal strings. No JavaScript floating point is used for token
 * quantities anywhere in this module.
 */

export const U64_MAX = BigInt("18446744073709551615");

const TEN = BigInt(10);
const ZERO = BigInt(0);

export function pow10(exponent: number): bigint {
  return TEN ** BigInt(exponent);
}

export type AmountError =
  | "empty"
  | "malformed"
  | "negative"
  | "zero"
  | "too-many-decimals"
  | "too-large";

export type AmountResult = { ok: true; raw: bigint } | { ok: false; error: AmountError };

/**
 * Parse a user-typed decimal amount into raw base units for a token with
 * `decimals` decimal places. Accepts "1", "1.5", ".5", "1,000.25" (commas as
 * thousands separators only). Rejects more fractional digits than the token
 * supports instead of silently rounding.
 */
export function parseDecimalToRaw(input: string, decimals: number): AmountResult {
  const trimmed = input.trim();
  if (trimmed === "") return { ok: false, error: "empty" };
  if (/^[-−]/.test(trimmed)) return { ok: false, error: "negative" };
  let body = trimmed;
  if (body.includes(",")) {
    // Commas allowed only as correctly placed thousands separators.
    if (!/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(body)) return { ok: false, error: "malformed" };
    body = body.replace(/,/g, "");
  }
  const match = /^(\d*)(?:\.(\d*))?$/.exec(body);
  if (!match || (match[1] === "" && (match[2] ?? "") === "")) return { ok: false, error: "malformed" };
  const whole = match[1] === "" ? "0" : match[1];
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) return { ok: false, error: "too-many-decimals" };
  const raw = BigInt(whole) * pow10(decimals) + BigInt(fraction.padEnd(decimals, "0") || "0");
  if (raw === ZERO) return { ok: false, error: "zero" };
  if (raw > U64_MAX) return { ok: false, error: "too-large" };
  return { ok: true, raw };
}

/** Format raw base units as an exact decimal string, trailing zeros trimmed. */
export function formatRaw(raw: bigint, decimals: number): string {
  const negative = raw < ZERO;
  const abs = negative ? -raw : raw;
  const scale = pow10(decimals);
  const whole = abs / scale;
  const fraction = (abs % scale).toString().padStart(decimals, "0").replace(/0+$/, "");
  const wholeText = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${wholeText}${fraction ? `.${fraction}` : ""}`;
}

/** A finite decimal number held exactly as `digits / 10^scale`. */
export interface ExactDecimal {
  digits: bigint;
  scale: number;
}

/**
 * Parse a non-negative decimal string such as "1.0032690125398187" or
 * "1e-7" exactly. Returns null for anything else.
 */
export function parseExactDecimal(text: string): ExactDecimal | null {
  const match = /^(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(text.trim());
  if (!match) return null;
  const fraction = match[2] ?? "";
  let digits = BigInt(match[1] + fraction);
  let scale = fraction.length - Number(match[3] ?? "0");
  if (scale < 0) {
    digits *= pow10(-scale);
    scale = 0;
  }
  return { digits, scale };
}

/** True when the string is a plain non-negative integer (raw base units). */
export function isRawAmount(value: unknown): value is string {
  return typeof value === "string" && /^\d{1,20}$/.test(value) && BigInt(value) <= U64_MAX;
}
