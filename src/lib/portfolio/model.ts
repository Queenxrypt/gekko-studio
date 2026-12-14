import { TOKENISED_PRODUCTS, UNDERLYING_ASSETS } from "@/lib/catalogue/catalogue";
import { describeFailure, type ProductLiveContext } from "@/lib/catalogue/live-types";
import { CATEGORY_LABELS, type AssetCategory } from "@/lib/catalogue/types";
import type { CoinGeckoErrorKind } from "@/lib/coingecko/errors";
import { formatUtc } from "@/lib/format";
import type { CoinMarket } from "@/lib/coingecko/validate";
import type { OwnedMint } from "@/lib/solana/parse";
import { distribute } from "@/lib/studio/allocation";
import { FULL_BP } from "@/lib/studio/units";
import { parseExactDecimal, pow10 } from "@/lib/trade/decimal";
import { rawToDisplay } from "@/lib/trade/scaled";
import type { MintStateResult } from "@/lib/trade/token-state";
import { USDC_MINT, WRAPPED_SOL_MINT } from "@/lib/trade/tokens";

/**
 * Portfolio: a read-only view of what a Solana wallet actually holds.
 * Browser-safe and pure, so every rule below is unit-tested:
 * - Identity only by exact mint: catalogue products, SOL, wrapped SOL and
 *   USDC. Every other mint is "unrecognised" and shown by its mint only.
 * - Amounts are exact: raw base units x the active multiplier from a mint
 *   read together with the Solana Clock, truncated to the mint's decimals.
 * - Values are exact integer cents from the exact amount and CoinGecko's
 *   price, rounded half up once per holding.
 * - A headline total exists only when every balance was read and every
 *   non-zero recognised holding has a live price. Otherwise a separately
 *   labelled subtotal of priced holdings is shown with what it leaves out.
 * - No cost basis, profit, returns or history.
 */

const ZERO = BigInt(0);
const HUNDRED = BigInt(100);
const TWO = BigInt(2);

/** CoinGecko's last update must be within this of our fetch to count as live (same rule as Discover). */
const PRICE_STALE_AFTER_MS = 30 * 60 * 1000;

export type Settled<T> = { ok: true; value: T } | { ok: false; message: string };

export type HoldingIdentity =
  | { kind: "sol" }
  | { kind: "wrapped-sol" }
  | { kind: "usdc" }
  | {
      kind: "product";
      productId: string;
      symbol: string;
      issuer: string;
      assetId: string;
      assetName: string;
      category: AssetCategory;
      categoryLabel: string;
      /** CoinGecko's exact-mint identity check for this product. */
      coingecko: "confirmed" | "confirmed-earlier" | "mismatch" | "unchecked";
    }
  | { kind: "unrecognised" };

export type PriceInfo =
  | { state: "live"; usd: string; change24h: number | null; at: string; basis: PriceBasis }
  | { state: "stale"; usd: string; change24h: number | null; at: string; reason: string; basis: PriceBasis }
  | { state: "none"; reason: string };

/** Which CoinGecko price a holding uses. Product prices are the token's own market price. */
export type PriceBasis = "token" | "sol" | "usdc";

export interface Holding {
  /** null for native SOL. */
  mint: string | null;
  program: "native" | "token" | "token-2022" | "unknown";
  identity: HoldingIdentity;
  rawAmount: string;
  decimals: number;
  /** Exact display amount, or null when it cannot be computed. */
  amount: string | null;
  /** Active Scaled UI Amount multiplier used for `amount`, if any. */
  multiplier: string | null;
  /** Why `amount` is null, or another note about the balance. */
  amountNote: string | null;
  frozen: boolean;
  price: PriceInfo;
  /** Exact integer cents as a decimal string, or null when not valued. */
  valueCents: string | null;
  valueBasis: "live" | "stale" | null;
}

export interface Exclusion {
  label: string;
  reason: string;
}

export interface AllocationGroup {
  key: string;
  label: string;
  kind: "rwa" | "other";
  /** Members' display names (for the "Not an RWA product" bucket). */
  members: string[];
  cents: string;
  bp: number;
}

export type AllocationDimension = "asset" | "issuer" | "category";

export interface Portfolio {
  owner: string;
  readAt: string;
  /** Clock slot of the mint read (lowest, if read in several calls). */
  slot: number | null;
  reads: { sol: ReadStatus; token: ReadStatus; token2022: ReadStatus; mints: ReadStatus };
  /** True when SOL and both token programs were read. */
  balancesComplete: boolean;
  holdings: Holding[];
  /** Unrecognised token accounts with a zero balance, not listed. */
  hiddenEmptyAccounts: number;
  totals: {
    /** Present only when the approved rule is met. */
    headlineCents: string | null;
    /** Why there is no headline total. Empty when there is one. */
    headlineBlockers: string[];
    /** Sum of every holding valued at a live or stale price. */
    pricedSubtotalCents: string;
    subtotalIncludesStale: boolean;
    valuedCount: number;
    excluded: Exclusion[];
  };
  /** Allocations over the figure shown: the headline total, or else the priced subtotal. */
  allocation: { basis: "headline" | "subtotal" | null; groups: Record<AllocationDimension, AllocationGroup[]> };
}

export type ReadStatus = { ok: true } | { ok: false; message: string };

/** A base-asset (SOL, USDC) price source with the same live/stale/unavailable rules as products. */
export type BaseMarket =
  | { state: "live"; market: CoinMarket; fetchedAt: string }
  | { state: "stale"; market: CoinMarket; fetchedAt: string; failedAt: string; reason: CoinGeckoErrorKind }
  | { state: "unavailable"; reason: CoinGeckoErrorKind };

export interface PortfolioInputs {
  owner: string;
  readAt: string;
  sol: Settled<string>;
  token: Settled<OwnedMint[]>;
  token2022: Settled<OwnedMint[]>;
  /** Mint states (read with the Clock), or why they could not be read. */
  mints: Settled<{ states: ReadonlyMap<string, MintStateResult>; slot: number | null }>;
  /** Live CoinGecko context per catalogue product ID held. */
  products: ReadonlyMap<string, ProductLiveContext>;
  baseMarkets: { sol: BaseMarket; usdc: BaseMarket };
}

// ---------------------------------------------------------------- identity

const PRODUCTS_BY_MINT = new Map(TOKENISED_PRODUCTS.map((p) => [p.mint, p]));

/** Identity by exact mint only. Names and symbols are never used. */
export function identifyMint(mint: string): HoldingIdentity {
  if (mint === WRAPPED_SOL_MINT) return { kind: "wrapped-sol" };
  if (mint === USDC_MINT) return { kind: "usdc" };
  const product = PRODUCTS_BY_MINT.get(mint);
  if (!product) return { kind: "unrecognised" };
  const asset = UNDERLYING_ASSETS.find((a) => a.id === product.assetId);
  if (!asset) return { kind: "unrecognised" };
  return {
    kind: "product",
    productId: product.id,
    symbol: product.symbol,
    issuer: product.issuer,
    assetId: asset.id,
    assetName: asset.name,
    category: asset.category,
    categoryLabel: CATEGORY_LABELS[asset.category],
    coingecko: "unchecked",
  };
}

/** Catalogue product IDs among these mints. */
export function heldProductIds(mints: readonly string[]): string[] {
  return mints.map((m) => PRODUCTS_BY_MINT.get(m)?.id).filter((id): id is string => typeof id === "string");
}

export function identityLabel(identity: HoldingIdentity): string {
  switch (identity.kind) {
    case "sol":
      return "SOL";
    case "wrapped-sol":
      return "Wrapped SOL";
    case "usdc":
      return "USDC";
    case "product":
      return `${identity.symbol} (${identity.issuer})`;
    case "unrecognised":
      return "Unrecognised token";
  }
}

// ---------------------------------------------------------------- exact maths

/**
 * Exact amount text without digit grouping (formatRaw groups thousands for
 * display; amounts here feed exact maths and the response validator).
 */
function exactAmount(raw: bigint, decimals: number, multiplier: string | null): string {
  return rawToDisplay(raw, decimals, multiplier).split(",").join("");
}

/** Exact decimal text for a finite, non-negative JS number from a provider (e.g. 1e-7 -> exact). */
export function priceText(value: number): string | null {
  if (!Number.isFinite(value) || value < 0) return null;
  const text = String(value);
  return parseExactDecimal(text) ? text : null;
}

/** amount x price in integer cents, rounded half up. Both are non-negative decimal strings. */
export function valueInCents(amount: string, price: string): bigint {
  const a = parseExactDecimal(amount);
  const p = parseExactDecimal(price);
  if (!a || !p) throw new Error("invalid decimal");
  const scale = pow10(a.scale + p.scale);
  return (a.digits * p.digits * HUNDRED * TWO + scale) / (scale * TWO);
}

// ---------------------------------------------------------------- prices

function isProviderStale(lastUpdated: string | null, fetchedAt: string): boolean {
  const updated = lastUpdated === null ? Number.NaN : Date.parse(lastUpdated);
  const fetched = Date.parse(fetchedAt);
  return Number.isNaN(updated) || Number.isNaN(fetched) || fetched - updated > PRICE_STALE_AFTER_MS;
}

function fromMarket(
  price: number | null,
  change24h: number | null,
  lastUpdated: string | null,
  fetchedAt: string,
  basis: PriceBasis,
  failure: { failedAt: string; reason: CoinGeckoErrorKind } | null,
): PriceInfo {
  const usd = price === null ? null : priceText(price);
  if (usd === null) return { state: "none", reason: "CoinGecko returned no usable price." };
  const at = lastUpdated ?? fetchedAt;
  if (failure) {
    return {
      state: "stale",
      usd,
      change24h,
      at,
      basis,
      reason: `Last good price, fetched ${formatUtc(fetchedAt)}. The latest refresh failed: ${describeFailure(failure.reason)}`,
    };
  }
  if (isProviderStale(lastUpdated, fetchedAt)) {
    return { state: "stale", usd, change24h, at, basis, reason: "CoinGecko had not updated this price for over 30 minutes when it was fetched." };
  }
  return { state: "live", usd, change24h, at, basis };
}

export function productPrice(context: ProductLiveContext | undefined): { price: PriceInfo; check: Extract<HoldingIdentity, { kind: "product" }>["coingecko"] } {
  if (!context || context.state === "loading") return { price: { state: "none", reason: "No CoinGecko data was read." }, check: "unchecked" };
  if (context.state === "not-integrated") {
    return { price: { state: "none", reason: "Live CoinGecko data is not enabled for this asset yet." }, check: "unchecked" };
  }
  if (context.state === "unavailable") return { price: { state: "none", reason: describeFailure(context.reason) }, check: "unchecked" };
  const { view } = context;
  const check = view.check.status === "matched" ? (context.state === "live" ? "confirmed" : "confirmed-earlier") : "mismatch";
  if (check === "mismatch") {
    return { price: { state: "none", reason: "CoinGecko's data does not match this mint, so it is not priced." }, check };
  }
  if (!view.market) return { price: { state: "none", reason: view.marketNote ?? "CoinGecko returned no market data." }, check };
  const failure = context.state === "stale" ? { failedAt: context.failedAt, reason: context.reason } : null;
  return {
    price: fromMarket(view.market.currentPrice, view.market.priceChangePercentage24h, view.market.lastUpdated, context.fetchedAt, "token", failure),
    check,
  };
}

export function basePrice(base: BaseMarket, basis: "sol" | "usdc"): PriceInfo {
  if (base.state === "unavailable") return { state: "none", reason: describeFailure(base.reason) };
  const failure = base.state === "stale" ? { failedAt: base.failedAt, reason: base.reason } : null;
  return fromMarket(base.market.currentPrice, base.market.priceChangePercentage24h, base.market.lastUpdated, base.fetchedAt, basis, failure);
}

// ---------------------------------------------------------------- build

const ORDER: Record<HoldingIdentity["kind"], number> = { sol: 0, "wrapped-sol": 1, usdc: 2, product: 3, unrecognised: 4 };

function isRecognised(h: Holding): boolean {
  return h.identity.kind !== "unrecognised";
}

function isNonZero(h: Holding): boolean {
  return BigInt(h.rawAmount) > ZERO;
}

export function buildPortfolio(input: PortfolioInputs): Portfolio {
  const reads = {
    sol: status(input.sol),
    token: status(input.token),
    token2022: status(input.token2022),
    mints: status(input.mints),
  };
  const balancesComplete = input.sol.ok && input.token.ok && input.token2022.ok;
  const mintStates = input.mints.ok ? input.mints.value.states : new Map<string, MintStateResult>();
  const holdings: Holding[] = [];
  let hiddenEmptyAccounts = 0;

  if (input.sol.ok) {
    holdings.push(
      priced(
        {
          mint: null,
          program: "native",
          identity: { kind: "sol" },
          rawAmount: input.sol.value,
          decimals: 9,
          amount: exactAmount(BigInt(input.sol.value), 9, null),
          multiplier: null,
          amountNote: null,
          frozen: false,
        },
        basePrice(input.baseMarkets.sol, "sol"),
      ),
    );
  }

  const owned: { mint: OwnedMint; program: "token" | "token-2022" }[] = [
    ...(input.token.ok ? input.token.value.map((m) => ({ mint: m, program: "token" as const })) : []),
    ...(input.token2022.ok ? input.token2022.value.map((m) => ({ mint: m, program: "token-2022" as const })) : []),
  ];
  for (const { mint: m, program } of owned) {
    let identity = identifyMint(m.mint);
    if (identity.kind === "unrecognised" && BigInt(m.totalRaw) === ZERO) {
      hiddenEmptyAccounts += m.accounts;
      continue;
    }
    const state = mintStates.get(m.mint);
    let amount: string | null = null;
    let multiplier: string | null = null;
    let amountNote: string | null = null;
    if (state?.ok) {
      multiplier = state.state.multiplier;
      amount = exactAmount(BigInt(m.totalRaw), state.state.decimals, multiplier);
    } else if (program === "token") {
      // The original Token program has no extensions: raw / 10^decimals is exact.
      amount = exactAmount(BigInt(m.totalRaw), m.decimals, null);
    } else if (BigInt(m.totalRaw) === ZERO) {
      amount = "0";
    } else {
      amountNote = "The mint could not be read, so a Token-2022 multiplier cannot be ruled out. The amount is not shown.";
    }

    let price: PriceInfo;
    if (identity.kind === "product") {
      const p = productPrice(input.products.get(identity.productId));
      identity = { ...identity, coingecko: p.check };
      price = p.price;
    } else if (identity.kind === "usdc") {
      price = basePrice(input.baseMarkets.usdc, "usdc");
    } else if (identity.kind === "wrapped-sol") {
      price = basePrice(input.baseMarkets.sol, "sol");
    } else {
      price = { state: "none", reason: "Unrecognised token: not priced." };
    }
    holdings.push(
      priced(
        {
          mint: m.mint,
          program,
          identity,
          rawAmount: m.totalRaw,
          decimals: state?.ok ? state.state.decimals : m.decimals,
          amount,
          multiplier,
          amountNote,
          frozen: m.frozen,
        },
        price,
      ),
    );
  }

  holdings.sort((a, b) => {
    const k = ORDER[a.identity.kind] - ORDER[b.identity.kind];
    if (k !== 0) return k;
    if (a.identity.kind === "product" && b.identity.kind === "product") {
      return productOrder(a.identity.productId) - productOrder(b.identity.productId);
    }
    return (a.mint ?? "") < (b.mint ?? "") ? -1 : 1;
  });

  const totals = computeTotals(holdings, reads, balancesComplete);
  const basisHoldings = totals.headlineCents !== null
    ? holdings.filter((h) => h.valueBasis === "live" && isRecognised(h))
    : holdings.filter((h) => h.valueCents !== null);
  const allocation = {
    basis: totals.headlineCents !== null ? ("headline" as const) : totals.valuedCount > 0 ? ("subtotal" as const) : null,
    groups: {
      asset: allocate(basisHoldings, "asset"),
      issuer: allocate(basisHoldings, "issuer"),
      category: allocate(basisHoldings, "category"),
    },
  };

  return {
    owner: input.owner,
    readAt: input.readAt,
    slot: input.mints.ok ? input.mints.value.slot : null,
    reads,
    balancesComplete,
    holdings,
    hiddenEmptyAccounts,
    totals,
    allocation,
  };
}

function status(s: Settled<unknown>): ReadStatus {
  return s.ok ? { ok: true } : { ok: false, message: s.message };
}

function productOrder(id: string): number {
  return TOKENISED_PRODUCTS.findIndex((p) => p.id === id);
}

function priced(h: Omit<Holding, "price" | "valueCents" | "valueBasis">, price: PriceInfo): Holding {
  if (h.amount === null || price.state === "none" || h.identity.kind === "unrecognised") {
    return { ...h, price, valueCents: null, valueBasis: null };
  }
  return { ...h, price, valueCents: valueInCents(h.amount, price.usd).toString(), valueBasis: price.state };
}

function computeTotals(holdings: Holding[], reads: Portfolio["reads"], balancesComplete: boolean): Portfolio["totals"] {
  const blockers: string[] = [];
  const excluded: Exclusion[] = [];
  if (!reads.sol.ok) blockers.push("Your SOL balance could not be read.");
  if (!reads.token.ok) blockers.push("Tokens on the original Solana token program could not be read.");
  if (!reads.token2022.ok) blockers.push("Token-2022 tokens could not be read, including most catalogue products.");

  let unrecognised = 0;
  for (const h of holdings) {
    if (!isNonZero(h)) continue;
    const label = identityLabel(h.identity);
    if (!isRecognised(h)) {
      unrecognised += 1;
      continue;
    }
    if (h.amount === null) {
      blockers.push(`${label}: the amount could not be computed.`);
      excluded.push({ label, reason: h.amountNote ?? "Amount unavailable." });
    } else if (h.price.state === "none") {
      blockers.push(`${label} has no price: ${h.price.reason}`);
      excluded.push({ label, reason: h.price.reason });
    } else if (h.price.state === "stale") {
      blockers.push(`${label} has only a stale price.`);
    }
  }

  if (unrecognised > 0) {
    excluded.push({
      label: `${unrecognised.toLocaleString("en-US")} unrecognised token${unrecognised === 1 ? "" : "s"}`,
      reason: "Listed under Holdings by mint address. Not recognised by Gekko Studio, so not valued.",
    });
  }

  let subtotal = ZERO;
  let includesStale = false;
  let valuedCount = 0;
  for (const h of holdings) {
    if (h.valueCents === null || !isNonZero(h)) continue;
    subtotal += BigInt(h.valueCents);
    valuedCount += 1;
    if (h.valueBasis === "stale") includesStale = true;
  }

  const headline = balancesComplete && blockers.length === 0 ? subtotal.toString() : null;
  return {
    headlineCents: headline,
    headlineBlockers: headline === null ? blockers : [],
    pricedSubtotalCents: subtotal.toString(),
    subtotalIncludesStale: includesStale,
    valuedCount,
    excluded,
  };
}

const OTHER_KEY = "not-rwa";
const OTHER_LABEL = "Not an RWA product";

function allocate(holdings: Holding[], dimension: AllocationDimension): AllocationGroup[] {
  const groups = new Map<string, { label: string; kind: "rwa" | "other"; members: Set<string>; cents: bigint }>();
  for (const h of holdings) {
    if (h.valueCents === null || !isNonZero(h)) continue;
    const id = h.identity;
    let key: string;
    let label: string;
    let kind: "rwa" | "other" = "rwa";
    if (id.kind === "product") {
      key = dimension === "asset" ? id.assetId : dimension === "issuer" ? id.issuer : id.category;
      label = dimension === "asset" ? id.assetName : dimension === "issuer" ? id.issuer : id.categoryLabel;
    } else {
      key = OTHER_KEY;
      label = OTHER_LABEL;
      kind = "other";
    }
    const g = groups.get(key) ?? { label, kind, members: new Set<string>(), cents: ZERO };
    g.members.add(identityLabel(id));
    g.cents += BigInt(h.valueCents);
    groups.set(key, g);
  }
  const entries = [...groups.entries()].sort(([a, x], [b, y]) => (x.kind === y.kind ? (a < b ? -1 : 1) : x.kind === "rwa" ? -1 : 1));
  const total = entries.reduce((s, [, g]) => s + g.cents, ZERO);
  if (total === ZERO) return [];
  const bps = distribute(entries.map(([, g]) => g.cents), BigInt(FULL_BP));
  return entries.map(([key, g], i) => ({ key, label: g.label, kind: g.kind, members: [...g.members], cents: g.cents.toString(), bp: Number(bps[i]) }));
}
