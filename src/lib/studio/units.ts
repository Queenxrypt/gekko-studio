/**
 * Units for Studio planning maths. Pure, browser-safe, no floating point.
 *
 * - Allocation shares are integer basis points: 10,000 bp = 100%, 1 bp = 0.01%.
 * - Money is integer US cents held as bigint.
 *
 * User input is parsed from text digit by digit, never through parseFloat,
 * so "0.1" + "0.2" style drift cannot enter the calculations.
 */

export const FULL_BP = 10_000;

/** Highest hypothetical portfolio value Studio accepts: $1,000,000,000. */
export const MAX_VALUE_CENTS = BigInt(100_000_000_000);

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: string };

const DECIMAL = /^(\d+)(?:\.(\d*))?$/;

/** Split "1,234.5" into integer and fraction digits, or null if malformed. */
function decimalParts(text: string): { whole: string; fraction: string } | null {
  const match = DECIMAL.exec(text);
  if (!match) return null;
  return { whole: match[1], fraction: match[2] ?? "" };
}

/**
 * Parse a hypothetical portfolio value typed in US dollars.
 * Accepts "1000", "1,000.50", "$1,000" and surrounding spaces.
 */
export function parseUsdInput(input: string): ParseResult<bigint> {
  const trimmed = input.trim();
  if (trimmed === "") return { ok: false, reason: "Enter an amount in US dollars." };
  if (/^[-−]/.test(trimmed.replace(/^\$/, "")) || trimmed.startsWith("-$")) {
    return { ok: false, reason: "The amount cannot be negative." };
  }
  const cleaned = trimmed.replace(/^\$\s*/, "");
  // Commas are allowed only as thousands separators in the whole-number part.
  if (cleaned.includes(",") && !/^\d{1,3}(,\d{3})*(\.\d*)?$/.test(cleaned)) {
    return { ok: false, reason: "Enter a number, for example 1,000 or 2500.50." };
  }
  const parts = decimalParts(cleaned.replaceAll(",", ""));
  if (!parts) return { ok: false, reason: "Enter a number, for example 1,000 or 2500.50." };
  if (parts.fraction.length > 2) return { ok: false, reason: "Use at most 2 decimal places (cents)." };
  const cents = BigInt(parts.whole) * BigInt(100) + BigInt(parts.fraction.padEnd(2, "0") || "0");
  if (cents === BigInt(0)) return { ok: false, reason: "Enter an amount above $0." };
  if (cents > MAX_VALUE_CENTS) return { ok: false, reason: "Enter an amount up to $1,000,000,000." };
  return { ok: true, value: cents };
}

/** Parse a percentage typed by the user ("12.5", "12.5%") into basis points. */
export function parsePercentInput(input: string): ParseResult<number> {
  const trimmed = input.trim().replace(/\s*%$/, "");
  if (trimmed === "") return { ok: false, reason: "Enter a percentage from 0 to 100." };
  if (/^[-−]/.test(trimmed)) return { ok: false, reason: "A percentage cannot be negative." };
  const parts = decimalParts(trimmed);
  if (!parts) return { ok: false, reason: "Enter a number from 0 to 100." };
  if (parts.fraction.length > 2) return { ok: false, reason: "Use at most 2 decimal places." };
  if (parts.whole.length > 3) return { ok: false, reason: "Enter a number from 0 to 100." };
  const bp = Number(parts.whole) * 100 + Number(parts.fraction.padEnd(2, "0") || "0");
  if (bp > FULL_BP) return { ok: false, reason: "A single share cannot be above 100%." };
  return { ok: true, value: bp };
}

const groupDigits = new Intl.NumberFormat("en-US");

/** "$1,234.56" from integer cents. Exact: no conversion to a JS number. */
export function formatCents(cents: bigint): string {
  const negative = cents < BigInt(0);
  const abs = negative ? -cents : cents;
  const whole = groupDigits.format(abs / BigInt(100));
  const fraction = (abs % BigInt(100)).toString().padStart(2, "0");
  return `${negative ? "−" : ""}$${whole}.${fraction}`;
}

/** "12.5%" from basis points (trailing zeros dropped). */
export function formatBp(bp: number): string {
  return `${bpNumber(Math.abs(bp))}%`;
}

/** Change between two shares in percentage points: "+12.5 pts", "−3 pts", "No change". */
export function formatBpDelta(deltaBp: number): string {
  if (deltaBp === 0) return "No change";
  const sign = deltaBp > 0 ? "+" : "−";
  return `${sign}${bpNumber(Math.abs(deltaBp))} pts`;
}

/** Basis points as an editable percentage string: 1250 → "12.5". */
export function bpToInput(bp: number): string {
  return bpNumber(bp);
}

function bpNumber(bp: number): string {
  const whole = Math.trunc(bp / 100);
  const fraction = (bp % 100).toString().padStart(2, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : `${whole}`;
}
