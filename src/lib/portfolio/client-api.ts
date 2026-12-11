import { isRawAmount, parseExactDecimal } from "@/lib/trade/decimal";
import type { AllocationGroup, Exclusion, Holding, HoldingIdentity, Portfolio, PriceInfo, ReadStatus } from "./model";

/**
 * Browser-side validation of /api/portfolio responses. Anything unexpected
 * returns null, and the page shows "could not be read" rather than guessing.
 */

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string";
const strOrNull = (v: unknown): v is string | null => v === null || typeof v === "string";
const numOrNull = (v: unknown): v is number | null => v === null || (typeof v === "number" && Number.isFinite(v));
const decimal = (v: unknown): v is string => typeof v === "string" && parseExactDecimal(v) !== null;
const cents = (v: unknown): v is string => typeof v === "string" && /^\d{1,30}$/.test(v);

function readStatus(v: unknown): ReadStatus | null {
  if (!isRec(v)) return null;
  if (v.ok === true) return { ok: true };
  if (v.ok === false && str(v.message)) return { ok: false, message: v.message };
  return null;
}

const CHECKS = ["confirmed", "confirmed-earlier", "mismatch", "unchecked"] as const;

function readIdentity(v: unknown): HoldingIdentity | null {
  if (!isRec(v)) return null;
  switch (v.kind) {
    case "sol":
    case "wrapped-sol":
    case "usdc":
    case "unrecognised":
      return { kind: v.kind };
    case "product":
      if (![v.productId, v.symbol, v.issuer, v.assetId, v.assetName, v.categoryLabel].every(str)) return null;
      if (v.category !== "stocks" && v.category !== "etfs" && v.category !== "commodities") return null;
      if (!CHECKS.includes(v.coingecko as (typeof CHECKS)[number])) return null;
      return {
        kind: "product",
        productId: v.productId as string,
        symbol: v.symbol as string,
        issuer: v.issuer as string,
        assetId: v.assetId as string,
        assetName: v.assetName as string,
        category: v.category,
        categoryLabel: v.categoryLabel as string,
        coingecko: v.coingecko as (typeof CHECKS)[number],
      };
    default:
      return null;
  }
}

function readPrice(v: unknown): PriceInfo | null {
  if (!isRec(v)) return null;
  if (v.state === "none") return str(v.reason) ? { state: "none", reason: v.reason } : null;
  if (v.basis !== "token" && v.basis !== "sol" && v.basis !== "usdc") return null;
  if (!decimal(v.usd) || !numOrNull(v.change24h) || !str(v.at)) return null;
  if (v.state === "live") return { state: "live", usd: v.usd, change24h: v.change24h, at: v.at, basis: v.basis };
  if (v.state === "stale" && str(v.reason)) return { state: "stale", usd: v.usd, change24h: v.change24h, at: v.at, reason: v.reason, basis: v.basis };
  return null;
}

const PROGRAMS = ["native", "token", "token-2022", "unknown"] as const;

function readHolding(v: unknown): Holding | null {
  if (!isRec(v)) return null;
  const identity = readIdentity(v.identity);
  const price = readPrice(v.price);
  if (!identity || !price || !strOrNull(v.mint) || !PROGRAMS.includes(v.program as (typeof PROGRAMS)[number])) return null;
  if (!isRawAmount(v.rawAmount) || typeof v.decimals !== "number" || !Number.isSafeInteger(v.decimals)) return null;
  if (!(v.amount === null || decimal(v.amount)) || !(v.multiplier === null || decimal(v.multiplier)) || !strOrNull(v.amountNote)) return null;
  if (typeof v.frozen !== "boolean" || !(v.valueCents === null || cents(v.valueCents))) return null;
  if (v.valueBasis !== null && v.valueBasis !== "live" && v.valueBasis !== "stale") return null;
  return {
    mint: v.mint,
    program: v.program as Holding["program"],
    identity,
    rawAmount: v.rawAmount,
    decimals: v.decimals,
    amount: v.amount as string | null,
    multiplier: v.multiplier as string | null,
    amountNote: v.amountNote,
    frozen: v.frozen,
    price,
    valueCents: v.valueCents as string | null,
    valueBasis: v.valueBasis as Holding["valueBasis"],
  };
}

function readGroups(v: unknown): AllocationGroup[] | null {
  if (!Array.isArray(v)) return null;
  const out: AllocationGroup[] = [];
  for (const g of v) {
    if (!isRec(g) || !str(g.key) || !str(g.label) || (g.kind !== "rwa" && g.kind !== "other") || !cents(g.cents)) return null;
    if (!Array.isArray(g.members) || !g.members.every(str) || typeof g.bp !== "number" || !Number.isInteger(g.bp)) return null;
    out.push({ key: g.key, label: g.label, kind: g.kind, members: g.members as string[], cents: g.cents, bp: g.bp });
  }
  return out;
}

function list<T>(v: unknown, read: (x: unknown) => T | null): T[] | null {
  if (!Array.isArray(v)) return null;
  const out: T[] = [];
  for (const x of v) {
    const r = read(x);
    if (r === null) return null;
    out.push(r);
  }
  return out;
}

const readExclusion = (v: unknown): Exclusion | null => (isRec(v) && str(v.label) && str(v.reason) ? { label: v.label, reason: v.reason } : null);

/** A Portfolio from `{ ok: true, portfolio }`, or null. */
export function readPortfolioResponse(body: unknown): Portfolio | null {
  if (!isRec(body) || body.ok !== true || !isRec(body.portfolio)) return null;
  const p = body.portfolio;
  if (!str(p.owner) || !str(p.readAt) || !(p.slot === null || (typeof p.slot === "number" && Number.isSafeInteger(p.slot)))) return null;
  if (!isRec(p.reads)) return null;
  const reads = { sol: readStatus(p.reads.sol), token: readStatus(p.reads.token), token2022: readStatus(p.reads.token2022), mints: readStatus(p.reads.mints) };
  if (!reads.sol || !reads.token || !reads.token2022 || !reads.mints) return null;
  const holdings = list(p.holdings, readHolding);
  if (!holdings || typeof p.balancesComplete !== "boolean" || typeof p.hiddenEmptyAccounts !== "number") return null;
  const t = p.totals;
  if (!isRec(t) || !(t.headlineCents === null || cents(t.headlineCents)) || !cents(t.pricedSubtotalCents)) return null;
  if (!Array.isArray(t.headlineBlockers) || !t.headlineBlockers.every(str) || typeof t.subtotalIncludesStale !== "boolean") return null;
  const excluded = list(t.excluded, readExclusion);
  if (!excluded || typeof t.valuedCount !== "number") return null;
  const a = p.allocation;
  if (!isRec(a) || !(a.basis === null || a.basis === "headline" || a.basis === "subtotal") || !isRec(a.groups)) return null;
  const asset = readGroups(a.groups.asset);
  const issuer = readGroups(a.groups.issuer);
  const category = readGroups(a.groups.category);
  if (!asset || !issuer || !category) return null;
  return {
    owner: p.owner,
    readAt: p.readAt,
    slot: p.slot as number | null,
    reads: { sol: reads.sol, token: reads.token, token2022: reads.token2022, mints: reads.mints },
    balancesComplete: p.balancesComplete,
    holdings,
    hiddenEmptyAccounts: p.hiddenEmptyAccounts,
    totals: {
      headlineCents: t.headlineCents as string | null,
      headlineBlockers: t.headlineBlockers as string[],
      pricedSubtotalCents: t.pricedSubtotalCents,
      subtotalIncludesStale: t.subtotalIncludesStale,
      valuedCount: t.valuedCount,
      excluded,
    },
    allocation: { basis: a.basis as Portfolio["allocation"]["basis"], groups: { asset, issuer, category } },
  };
}

/** A user-facing message from an error body, or the fallback. */
export function readPortfolioError(body: unknown, fallback: string): string {
  return isRec(body) && str(body.message) && body.message !== "" ? body.message.slice(0, 300) : fallback;
}
