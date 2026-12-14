import { isRawAmount } from "./decimal";

/**
 * Validation and normalisation of Jupiter Swap API V2 responses
 * (https://developers.jup.ag/docs/api-reference/swap, read December 10, 2026).
 * Browser-safe: no network access here.
 *
 * - inAmount, outAmount and otherAmountThreshold are raw base units (strings).
 * - priceImpact is in percentage points (-0.1 = -0.1%).
 * - transaction is null for a quote (no taker), "" when a taker was given but
 *   no transaction could be built, otherwise a base64 versioned transaction.
 */

export interface RouteStep {
  label: string;
  inputMint: string;
  outputMint: string;
  /** Share of the input routed through this step, 0-100. */
  percent: number;
}

export interface JupiterOrder {
  requestId: string;
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  /** Minimum output after slippage, raw base units. */
  otherAmountThreshold: string;
  slippageBps: number;
  /** Percentage points; null when Jupiter did not provide a finite number. */
  priceImpactPct: number | null;
  router: string;
  route: RouteStep[];
  /** Total fee rate in basis points, charged in feeMint. */
  feeBps: number | null;
  feeMint: string | null;
  /** Platform fee amount (raw, feeMint units) when Jupiter reports one. */
  platformFeeAmount: string | null;
  signatureFeeLamports: number;
  prioritizationFeeLamports: number;
  rentFeeLamports: number;
  gasless: boolean;
  /** Base64 transaction, or null for a quote. "" is normalised to null with buildError set. */
  transaction: string | null;
  transactionVersion: number | null;
  lastValidBlockHeight: string | null;
  /** RFQ quote expiry from the market maker, when provided. */
  expireAt: string | null;
  inUsdValue: number | null;
  outUsdValue: number | null;
  /** Set when a taker was given but Jupiter could not build a transaction. */
  buildError: { code: number | null; message: string } | null;
}

export class JupiterParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JupiterParseError";
  }
}

type Rec = Record<string, unknown>;

function rec(value: unknown, what: string): Rec {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new JupiterParseError(`${what} is not an object`);
  return value as Rec;
}

function reqString(o: Rec, key: string): string {
  const v = o[key];
  if (typeof v !== "string" || v === "") throw new JupiterParseError(`${key} missing`);
  return v;
}

function rawAmount(o: Rec, key: string): string {
  const v = o[key];
  if (!isRawAmount(v)) throw new JupiterParseError(`${key} is not a raw amount`);
  return v;
}

function optNumber(o: Rec, key: string): number | null {
  const v = o[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function lamports(o: Rec, key: string): number {
  const v = o[key];
  if (v === undefined || v === null) return 0;
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 0) throw new JupiterParseError(`${key} is not lamports`);
  return v;
}

function optString(o: Rec, key: string): string | null {
  const v = o[key];
  return typeof v === "string" && v !== "" ? v : null;
}

/**
 * Jupiter sends a market maker's expiry as Unix seconds in text, e.g.
 * "1797264302" (seen on live orders, December 14, 2026). Converted to an ISO
 * time here. Anything unreadable is kept as it is, and freshness() then
 * treats the order as expired rather than ignoring the deadline.
 */
function expiry(o: Rec): string | null {
  const v = o.expireAt;
  if (v === undefined || v === null || v === "") return null;
  const text = String(v);
  return /^\d{9,11}$/.test(text) ? new Date(Number(text) * 1000).toISOString() : text;
}

/** Parse a 200 response from GET /order. Throws JupiterParseError on bad shapes. */
export function parseJupiterOrder(json: unknown): JupiterOrder {
  const o = rec(json, "order");
  const routePlan = o.routePlan;
  if (!Array.isArray(routePlan)) throw new JupiterParseError("routePlan is not a list");
  const route = routePlan.map((step, i): RouteStep => {
    const s = rec(step, `route step ${i}`);
    const info = rec(s.swapInfo, `route step ${i} swapInfo`);
    const percent = s.percent;
    if (typeof percent !== "number" || !Number.isFinite(percent) || percent < 0 || percent > 100) {
      throw new JupiterParseError(`route step ${i} percent invalid`);
    }
    return {
      label: typeof info.label === "string" && info.label !== "" ? info.label : "Unnamed venue",
      inputMint: reqString(info, "inputMint"),
      outputMint: reqString(info, "outputMint"),
      percent,
    };
  });

  const slippage = o.slippageBps;
  if (typeof slippage !== "number" || !Number.isInteger(slippage) || slippage < 0 || slippage > 10_000) {
    throw new JupiterParseError("slippageBps invalid");
  }

  const tx = o.transaction;
  if (tx !== null && tx !== undefined && typeof tx !== "string") throw new JupiterParseError("transaction invalid");
  const errorCode = optNumber(o, "errorCode");
  const errorMessage = optString(o, "errorMessage") ?? optString(o, "error");
  const buildError =
    tx === "" ? { code: errorCode, message: errorMessage ?? "Jupiter could not build a transaction for this order." } : null;

  const platformFee = o.platformFee;
  const platformFeeAmount =
    typeof platformFee === "object" && platformFee !== null && isRawAmount((platformFee as Rec).amount)
      ? ((platformFee as Rec).amount as string)
      : null;

  const version = o.transactionVersion;
  const lvbh = o.lastValidBlockHeight;

  return {
    requestId: reqString(o, "requestId"),
    inputMint: reqString(o, "inputMint"),
    outputMint: reqString(o, "outputMint"),
    inAmount: rawAmount(o, "inAmount"),
    outAmount: rawAmount(o, "outAmount"),
    otherAmountThreshold: rawAmount(o, "otherAmountThreshold"),
    slippageBps: slippage,
    priceImpactPct: optNumber(o, "priceImpact"),
    router: typeof o.router === "string" ? o.router : typeof o.swapType === "string" ? o.swapType : "unknown",
    route,
    feeBps: optNumber(o, "feeBps"),
    feeMint: optString(o, "feeMint"),
    platformFeeAmount,
    signatureFeeLamports: lamports(o, "signatureFeeLamports"),
    prioritizationFeeLamports: lamports(o, "prioritizationFeeLamports"),
    rentFeeLamports: lamports(o, "rentFeeLamports"),
    gasless: o.gasless === true,
    transaction: typeof tx === "string" && tx !== "" ? tx : null,
    transactionVersion: version === 0 || version === 1 ? version : null,
    lastValidBlockHeight: typeof lvbh === "string" || typeof lvbh === "number" ? String(lvbh) : null,
    expireAt: expiry(o),
    inUsdValue: optNumber(o, "inUsdValue"),
    outUsdValue: optNumber(o, "outUsdValue"),
    buildError,
  };
}

/** Error text from a non-200 Jupiter body ({ error } or { errorMessage }), if any. */
export function readJupiterError(json: unknown): string | null {
  if (typeof json !== "object" || json === null) return null;
  const o = json as Rec;
  const text = optString(o, "error") ?? optString(o, "errorMessage") ?? optString(o, "message");
  return text ? text.slice(0, 300) : null;
}

/** /order errorCode meanings, matched on router + code as Jupiter documents. */
export function describeOrderBuildError(router: string, code: number | null): string {
  if (router === "jupiterz") {
    if (code === 1) return "Your wallet does not hold enough of the input token for this swap.";
    if (code === 2) return "Your wallet is missing the token account this swap needs.";
    if (code === 3) return "The market maker’s quote could not be turned into a transaction.";
  } else {
    if (code === 1) return "Your wallet does not hold enough of the input token for this swap.";
    if (code === 2) return "Your wallet does not hold enough SOL to pay the network fee.";
    if (code === 3) return "This swap is below the minimum size for a gasless transaction.";
  }
  return "Jupiter could not build a transaction for this order.";
}

export type ExecuteOutcome =
  | { status: "success"; signature: string; slot: string | null; totalInputAmount: string | null; totalOutputAmount: string | null }
  | { status: "failed"; signature: string | null; code: number | null; message: string };

/** Parse a POST /execute response body (200, 400 or 500). */
export function parseExecuteResponse(json: unknown): ExecuteOutcome {
  const o = rec(json, "execute response");
  const signature = optString(o, "signature");
  const code = optNumber(o, "code");
  if (o.status === "Success") {
    if (!signature) throw new JupiterParseError("successful execute without signature");
    return {
      status: "success",
      signature,
      slot: typeof o.slot === "string" || typeof o.slot === "number" ? String(o.slot) : null,
      totalInputAmount: isRawAmount(o.totalInputAmount) ? o.totalInputAmount : null,
      totalOutputAmount: isRawAmount(o.totalOutputAmount) ? o.totalOutputAmount : null,
    };
  }
  return { status: "failed", signature, code, message: describeExecuteCode(code, optString(o, "error")) };
}

/** Plain-language meaning of Jupiter /execute codes. */
export function describeExecuteCode(code: number | null, fallback: string | null): string {
  switch (code) {
    case -1:
      return "The order expired or was not found. Get a fresh order and review it again.";
    case -2:
    case -3:
      return "The signed transaction was not accepted. Nothing was submitted.";
    case -1000:
    case -2000:
      return "The transaction did not land on Solana.";
    case -1003:
      return "The transaction was not fully signed.";
    case -1004:
    case -1005:
    case -2003:
      return "The order expired before it landed. Get a fresh order.";
    case -2004:
      return "The market maker rejected the swap.";
    default:
      return fallback ? `Jupiter reported: ${fallback.slice(0, 200)}` : "The swap failed for an unknown reason.";
  }
}
