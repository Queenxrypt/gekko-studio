import { parseExactDecimal, isRawAmount } from "./decimal";
import type { BlockCause, CheckOutcome, GateCheck, UserAccountState } from "./gate";
import type { JupiterOrder, RouteStep } from "./jupiter";
import type { TokenState } from "./token-state";

/**
 * Browser-side validation of the JSON returned by Gekko Studio's own
 * /api/trade routes. The server already validated Jupiter and RPC data; the
 * browser checks again before using any amount, so a malformed or
 * unexpected body is shown as an error rather than as numbers.
 */

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const strOrNull = (v: unknown): string | null => (typeof v === "string" ? v : null);
const numOrNull = (v: unknown): number | null => (isNum(v) ? v : null);

export function readOrder(v: unknown): JupiterOrder | null {
  if (!isRec(v)) return null;
  if (typeof v.requestId !== "string" || typeof v.inputMint !== "string" || typeof v.outputMint !== "string") return null;
  if (!isRawAmount(v.inAmount) || !isRawAmount(v.outAmount) || !isRawAmount(v.otherAmountThreshold)) return null;
  if (!isNum(v.slippageBps) || !Array.isArray(v.route) || typeof v.router !== "string") return null;
  const route: RouteStep[] = [];
  for (const s of v.route) {
    if (!isRec(s) || typeof s.label !== "string" || typeof s.inputMint !== "string" || typeof s.outputMint !== "string" || !isNum(s.percent)) return null;
    route.push({ label: s.label, inputMint: s.inputMint, outputMint: s.outputMint, percent: s.percent });
  }
  const lamports = (k: string) => (Number.isSafeInteger(v[k]) && (v[k] as number) >= 0 ? (v[k] as number) : null);
  const sig = lamports("signatureFeeLamports");
  const prio = lamports("prioritizationFeeLamports");
  const rent = lamports("rentFeeLamports");
  if (sig === null || prio === null || rent === null) return null;
  const be = v.buildError;
  return {
    requestId: v.requestId,
    inputMint: v.inputMint,
    outputMint: v.outputMint,
    inAmount: v.inAmount,
    outAmount: v.outAmount,
    otherAmountThreshold: v.otherAmountThreshold,
    slippageBps: v.slippageBps,
    priceImpactPct: numOrNull(v.priceImpactPct),
    router: v.router,
    route,
    feeBps: numOrNull(v.feeBps),
    feeMint: strOrNull(v.feeMint),
    platformFeeAmount: isRawAmount(v.platformFeeAmount) ? v.platformFeeAmount : null,
    signatureFeeLamports: sig,
    prioritizationFeeLamports: prio,
    rentFeeLamports: rent,
    gasless: v.gasless === true,
    transaction: typeof v.transaction === "string" && v.transaction !== "" ? v.transaction : null,
    transactionVersion: v.transactionVersion === 0 || v.transactionVersion === 1 ? v.transactionVersion : null,
    lastValidBlockHeight: strOrNull(v.lastValidBlockHeight),
    expireAt: strOrNull(v.expireAt),
    inUsdValue: numOrNull(v.inUsdValue),
    outUsdValue: numOrNull(v.outUsdValue),
    buildError: isRec(be) && typeof be.message === "string" ? { code: numOrNull(be.code), message: be.message } : null,
  };
}

export function readTokenState(v: unknown): TokenState | null {
  if (!isRec(v)) return null;
  if (typeof v.mint !== "string" || (v.program !== "token" && v.program !== "token-2022")) return null;
  if (!Number.isSafeInteger(v.decimals) || (v.decimals as number) < 0 || (v.decimals as number) > 18) return null;
  if (!Number.isSafeInteger(v.slot) || !Number.isSafeInteger(v.unixTimestamp) || typeof v.readAt !== "string") return null;
  if (v.multiplier !== null && (typeof v.multiplier !== "string" || !parseExactDecimal(v.multiplier))) return null;
  if (!Array.isArray(v.extensions)) return null;
  const s = v.scaledUi;
  if (s !== null && !(isRec(s) && typeof s.multiplier === "string" && typeof s.newMultiplier === "string" && Number.isSafeInteger(s.newMultiplierEffectiveTimestamp))) return null;
  if ((s === null) !== (v.multiplier === null)) return null;
  return v as unknown as TokenState;
}

export interface QuoteResponse {
  order: JupiterOrder;
  receivedAt: string;
  tokenState: TokenState | null;
  tokenStateError: string | null;
}

export function readQuoteResponse(v: unknown): QuoteResponse | null {
  if (!isRec(v) || v.ok !== true || typeof v.receivedAt !== "string") return null;
  const order = readOrder(v.order);
  if (!order || order.transaction !== null) return null; // a quote must never carry a transaction
  const tokenState = v.tokenState === null ? null : readTokenState(v.tokenState);
  if (v.tokenState !== null && tokenState === null) return null;
  return { order, receivedAt: v.receivedAt, tokenState, tokenStateError: strOrNull(v.tokenStateError) };
}

export interface WalletBalances {
  solLamports: string;
  usdcRaw: string;
  productRaw: string;
  productAccount: UserAccountState;
  readAt: string;
}

function readAccounts(v: unknown): { totalRaw: string; account: UserAccountState } | null {
  if (!isRec(v) || !isRawAmount(v.totalRaw) || !isRec(v.account)) return null;
  const a = v.account;
  if (a.state === "none") return { totalRaw: v.totalRaw, account: { state: "none" } };
  if (a.state === "exists" && typeof a.frozen === "boolean") return { totalRaw: v.totalRaw, account: { state: "exists", frozen: a.frozen } };
  return null;
}

export function readWalletResponse(v: unknown): WalletBalances | null {
  if (!isRec(v) || v.ok !== true || !isRawAmount(v.solLamports) || typeof v.readAt !== "string") return null;
  const usdc = readAccounts(v.usdc);
  const product = readAccounts(v.product);
  if (!usdc || !product) return null;
  return { solLamports: v.solLamports, usdcRaw: usdc.totalRaw, productRaw: product.totalRaw, productAccount: product.account, readAt: v.readAt };
}

const OUTCOMES: readonly CheckOutcome[] = ["pass", "fail", "unresolved"];
const CAUSES: readonly BlockCause[] = ["product", "eligibility", "temporary", "order", "gekko", "input"];

/**
 * An order from /api/trade/order with the warnings from the server's checks
 * of that same order. Null if either can't be read: an order is never shown
 * for approval without its own warnings.
 */
export function readIssuedOrder(v: unknown): { order: JupiterOrder; warnings: string[] } | null {
  if (!isRec(v) || v.ok !== true || !isRec(v.gate) || v.gate.purchaseAllowed !== true || !Array.isArray(v.gate.checks) || v.gate.checks.length === 0) return null;
  const order = readOrder(v.order);
  if (!order) return null;
  const warnings = new Set<string>();
  for (const c of v.gate.checks) {
    if (!isRec(c) || !Array.isArray(c.warnings) || !c.warnings.every((w) => typeof w === "string")) return null;
    for (const w of c.warnings) warnings.add(w);
  }
  return { order, warnings: [...warnings] };
}

/** Checks returned with a 403 "purchase-blocked" answer from /api/trade/order. */
export function readBlockedChecks(v: unknown): GateCheck[] | null {
  if (!isRec(v) || v.error !== "purchase-blocked" || !isRec(v.gate) || !Array.isArray(v.gate.checks)) return null;
  const checks: GateCheck[] = [];
  for (const c of v.gate.checks) {
    if (!isRec(c) || typeof c.id !== "string" || typeof c.name !== "string" || typeof c.summary !== "string") return null;
    if (!OUTCOMES.includes(c.outcome as CheckOutcome)) return null;
    checks.push({ id: c.id as GateCheck["id"], name: c.name, outcome: c.outcome as CheckOutcome, summary: c.summary, cause: CAUSES.find((x) => x === c.cause) ?? null, warnings: [], evidence: [] });
  }
  return checks;
}
