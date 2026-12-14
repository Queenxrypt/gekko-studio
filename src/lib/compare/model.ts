import {
  describeFailure,
  type AssetLiveView,
  type AssetVenueView,
  type MarketView,
  type ProductLiveView,
  type VenueMarket,
} from "@/lib/catalogue/live-types";
import { issuerFacts, mainPowers, whoCanBuy } from "@/lib/catalogue/issuer-facts";
import { isListed } from "@/lib/catalogue/status";
import { CATEGORY_LABELS, type TokenisedProduct, type UnderlyingAsset } from "@/lib/catalogue/types";
import { formatSignedPercent, formatUsd, formatUsdCompact, formatUtc } from "@/lib/format";

/**
 * Pure comparison model. Asset-agnostic: it takes any underlying asset, its
 * tokenised products and whatever live data exists, and returns rows of
 * cells. No asset is named here, and nothing is ranked or scored: cells hold
 * sourced values or an explicit state saying why there is no value.
 */

/**
 * Distinct cell states (never interchangeable):
 * - value: a sourced value.
 * - stale: a sourced value from an earlier fetch, or one CoinGecko itself has not updated recently.
 * - not-provided: the source answered but returned nothing for this field.
 * - not-available: the field cannot be shown for this product (no live integration, identity not matched).
 * - not-checked: Gekko Studio has not checked this (issuer documents, restrictions, onchain state).
 * - unavailable-from-source: the request to the source failed.
 * - problem: a check ran and did not match.
 * - loading: live data is still loading.
 */
export type CellState =
  | "value"
  | "stale"
  | "not-provided"
  | "not-available"
  | "not-checked"
  | "unavailable-from-source"
  | "problem"
  | "loading";

export const CELL_STATE_LABELS: Record<Exclude<CellState, "value">, string> = {
  stale: "Stale",
  "not-provided": "Not provided",
  "not-available": "Not available",
  "not-checked": "Not checked",
  "unavailable-from-source": "Unavailable from source",
  problem: "Mismatch",
  loading: "Loading",
};

export type CellSource = "CoinGecko" | "Research";

export interface CompareCell {
  state: CellState;
  /** Display text for value/stale cells (and short text for others when useful). */
  text: string | null;
  /** Why the cell is in this state, or context for the value. */
  note: string | null;
  source: CellSource | null;
  href?: string;
  /** Value offered for copying (e.g. a mint address). */
  copy?: string;
  /** For venue rows: this product's markets, in CoinGecko's order. */
  venues?: VenueMarket[];
}

export type RowKey =
  | "underlying"
  | "product-name"
  | "issuer"
  | "network"
  | "mint"
  | "coingecko-check"
  | "price"
  | "change-24h"
  | "market-cap"
  | "volume-24h"
  | "market-updated"
  | "market-data"
  | "venues"
  | "spread-depth"
  | "product-info"
  | "what-you-hold"
  | "who-can-buy"
  | "issuer-controls"
  | "selling";

export interface CompareRow {
  key: RowKey;
  label: string;
  /** Short explanation under the row label. */
  help: string | null;
  cells: Record<string, CompareCell>;
}

export interface CompareGroup {
  key: "identity" | "market" | "venues" | "information";
  label: string;
  rows: CompareRow[];
}

export interface CompareProduct {
  id: string;
  symbol: string;
  issuer: string;
  /** False when it is no longer offered for discovery. It stays visible only if already picked. */
  listed: boolean;
}

export interface ComparisonModel {
  assetId: string;
  assetName: string;
  /** Caution when product prices are not directly comparable (e.g. gold units), or null. */
  priceNote: string | null;
  /** Overall state of live CoinGecko data for the asset. */
  liveState: AssetLiveView["state"] | "loading";
  liveFetchedAt: string | null;
  liveFailure: string | null;
  venueState: AssetVenueView["state"] | "loading";
  venuesFetchedAt: string | null;
  venuesTruncated: boolean;
  products: CompareProduct[];
  groups: CompareGroup[];
}

// ---------- cell helpers ----------

const cell = (state: CellState, text: string | null, note: string | null, source: CellSource | null, extra: Partial<CompareCell> = {}): CompareCell => ({ state, text, note, source, ...extra });

type LiveContext =
  | { kind: "loading" }
  | { kind: "not-integrated" }
  | { kind: "unavailable"; reason: string }
  | { kind: "data"; stale: boolean; staleNote: string | null; view: ProductLiveView | undefined; marketFailure: string | null };

function liveContext(live: AssetLiveView | null, productId: string): LiveContext {
  if (live === null) return { kind: "loading" };
  if (live.state === "not-integrated") return { kind: "not-integrated" };
  if (live.state === "unavailable") return { kind: "unavailable", reason: describeFailure(live.reason) };
  const stale = live.state === "stale";
  return {
    kind: "data",
    stale,
    staleNote: stale
      ? `Refresh failed at ${formatUtc(live.failedAt)} (${describeFailure(live.reason)}) Showing data fetched at ${formatUtc(live.fetchedAt)}.`
      : null,
    view: live.products[productId],
    marketFailure: live.marketFailure ? describeFailure(live.marketFailure) : null,
  };
}

const NOT_INTEGRATED_NOTE = "Live CoinGecko data is not enabled for this asset yet.";

function unmatchedNote(view: ProductLiveView | undefined): string {
  switch (view?.check.status) {
    case "not-linked":
    case undefined:
      return "No CoinGecko token ID is recorded for this product.";
    case "not-found":
      return "CoinGecko did not return this product, so no live data is shown.";
    default:
      return "Hidden because the CoinGecko identity check did not match.";
  }
}

/** A market field: value only for matched products with data; otherwise the precise reason. */
function marketCell(ctx: LiveContext, pick: (m: MarketView) => string | null, note: string | null = null): CompareCell {
  if (ctx.kind === "loading") return cell("loading", null, "Checking CoinGecko…", null);
  if (ctx.kind === "not-integrated") return cell("not-available", null, NOT_INTEGRATED_NOTE, null);
  if (ctx.kind === "unavailable") return cell("unavailable-from-source", null, ctx.reason, "CoinGecko");
  if (ctx.view?.check.status !== "matched") return cell("not-available", null, unmatchedNote(ctx.view), null);
  const market = ctx.view.market;
  if (!market) {
    return ctx.marketFailure
      ? cell("unavailable-from-source", null, ctx.marketFailure, "CoinGecko")
      : cell("not-provided", null, ctx.view.marketNote ?? "CoinGecko returned no market data for this token.", "CoinGecko");
  }
  const text = pick(market);
  if (text === null) return cell("not-provided", null, "CoinGecko returned no value for this field.", "CoinGecko");
  if (ctx.stale) return cell("stale", text, ctx.staleNote, "CoinGecko");
  if (market.providerStale) {
    return cell("stale", text, "CoinGecko has not updated this token's market data for over 30 minutes.", "CoinGecko");
  }
  return cell("value", text, note, "CoinGecko");
}

function venueCell(ctx: LiveContext, venues: AssetVenueView | null, productId: string): CompareCell {
  if (ctx.kind === "loading" || venues === null) return cell("loading", null, "Checking CoinGecko…", null);
  if (ctx.kind === "not-integrated" || venues.state === "not-integrated") {
    return cell("not-available", null, NOT_INTEGRATED_NOTE, null);
  }
  if (venues.state === "unavailable") {
    return cell("unavailable-from-source", null, describeFailure(venues.reason), "CoinGecko");
  }
  const list = venues.byProduct[productId];
  if (!list) {
    return cell("not-available", null, ctx.kind === "data" ? unmatchedNote(ctx.view) : null, null);
  }
  if (list.length === 0) return cell("not-provided", null, "CoinGecko lists no markets for this token.", "CoinGecko");
  const text = `${list.length} ${list.length === 1 ? "market" : "markets"}`;
  if (venues.state === "stale") {
    return cell("stale", text, `Refresh failed at ${formatUtc(venues.failedAt)}. Showing markets fetched at ${formatUtc(venues.fetchedAt)}.`, "CoinGecko", { venues: list });
  }
  return cell("value", text, null, "CoinGecko", { venues: list });
}

// ---------- builder ----------

/**
 * @param products the asset's products (any number, including none)
 * @param live     live view, or null while loading
 * @param venues   venue view, or null while loading
 */
export function buildComparison(
  asset: UnderlyingAsset,
  products: readonly TokenisedProduct[],
  live: AssetLiveView | null,
  venues: AssetVenueView | null,
): ComparisonModel {
  const integrated = Boolean(asset.coingecko);
  const rows = {
    identity: [] as CompareRow[],
    market: [] as CompareRow[],
    venues: [] as CompareRow[],
    information: [] as CompareRow[],
  };
  const row = (group: keyof typeof rows, key: RowKey, label: string, help: string | null, build: (p: TokenisedProduct, ctx: LiveContext) => CompareCell) => {
    const cells: Record<string, CompareCell> = {};
    for (const p of products) cells[p.id] = build(p, liveContext(live, p.id));
    rows[group].push({ key, label, help, cells });
  };
  const matched = (ctx: LiveContext) =>
    ctx.kind === "data" && ctx.view?.check.status === "matched" ? ctx.view.check : null;

  // Identity
  row("identity", "underlying", "Underlying asset", "What the token tracks. Not a holding of the asset itself.", () =>
    cell("value", `${asset.name} (${asset.ticker})`, `${CATEGORY_LABELS[asset.category]} · ${asset.tickerContext}`, "Research"),
  );
  row("identity", "product-name", "Product name", null, (p, ctx) => {
    const m = matched(ctx);
    if (m) return cell(ctx.kind === "data" && ctx.stale ? "stale" : "value", m.tokenName, `Symbol ${p.symbol}`, "CoinGecko");
    return cell("value", p.symbol, "Symbol from Gekko Studio’s research.", "Research");
  });
  row("identity", "issuer", "Issuer", null, (p, ctx) => {
    const m = matched(ctx);
    if (m) return cell(ctx.kind === "data" && ctx.stale ? "stale" : "value", m.issuerName, `CoinGecko issuer ID ${m.issuerId}`, "CoinGecko");
    return cell("value", p.issuer, "From Gekko Studio’s research.", "Research");
  });
  row("identity", "network", "Network", null, (p) => cell("value", p.network === "solana" ? "Solana" : p.network, null, "Research"));
  row("identity", "mint", "Solana mint", "Full address. Check it character by character before using it anywhere.", (p) =>
    cell("value", p.mint, "From Gekko Studio’s research.", "Research", { copy: p.mint, href: `https://explorer.solana.com/address/${p.mint}` }),
  );
  row("identity", "coingecko-check", "CoinGecko identity check", "Exact Solana mint, token ID and issuer ID. Not an onchain check.", (_p, ctx) => {
    if (ctx.kind === "loading") return cell("loading", null, "Checking CoinGecko…", null);
    if (ctx.kind === "not-integrated") return cell("not-available", null, NOT_INTEGRATED_NOTE, null);
    if (ctx.kind === "unavailable") return cell("unavailable-from-source", null, ctx.reason, "CoinGecko");
    const status = ctx.view?.check.status;
    if (status === "matched") return cell(ctx.stale ? "stale" : "value", "Matches CoinGecko", ctx.staleNote, "CoinGecko");
    if (status === "mint-mismatch" || status === "identity-mismatch") {
      return cell("problem", null, "CoinGecko's record does not match the curated mint, token or issuer. Live data is hidden.", "CoinGecko");
    }
    return cell("not-available", null, unmatchedNote(ctx.view), null);
  });

  // Market (CoinGecko). Collapsed to one row when the asset has no live integration.
  if (!integrated) {
    row("market", "market-data", "Market data", null, () => cell("not-available", null, NOT_INTEGRATED_NOTE, null));
  } else {
    row("market", "price", "Token price (USD)", "This token's own market price, not the underlying asset's price.", (_p, ctx) =>
      marketCell(ctx, (m) => (m.currentPrice === null ? null : formatUsd(m.currentPrice))),
    );
    row("market", "change-24h", "24h price change", null, (_p, ctx) =>
      marketCell(ctx, (m) => (m.priceChangePercentage24h === null ? null : formatSignedPercent(m.priceChangePercentage24h))),
    );
    row("market", "market-cap", "Market cap", "CoinGecko's figure across every network it tracks for this token, not Solana only.", (_p, ctx) =>
      marketCell(ctx, (m) => (m.marketCap === null ? null : formatUsdCompact(m.marketCap))),
    );
    row("market", "volume-24h", "24h volume", "CoinGecko's figure across every network and exchange it tracks, not Solana only.", (_p, ctx) =>
      marketCell(ctx, (m) => (m.totalVolume === null ? null : formatUsdCompact(m.totalVolume))),
    );
    row("market", "market-updated", "Last updated", "When CoinGecko last updated this token's market data.", (_p, ctx) =>
      marketCell(ctx, (m) => (m.lastUpdated === null ? null : formatUtc(m.lastUpdated))),
    );
  }

  // Trading venues (CoinGecko tickers). Same collapse rule.
  if (integrated) {
    const venueHelp = "Markets CoinGecko attributes to this token. CoinGecko gives no network for a market, so none is shown.";
    row("venues", "venues", "Trading venues", venueHelp, (p, ctx) => venueCell(ctx, venues, p.id));
    row("venues", "spread-depth", "Spread and 2% depth", "Per market, as CoinGecko reports them. Depth is the USD needed to move the price 2% up or down.", (p, ctx) =>
      venueCell(ctx, venues, p.id),
    );
  }

  // Information
  row("information", "product-info", "Product information", "CoinGecko's page for the token. Not issuer documentation.", (_p, ctx) => {
    const m = matched(ctx);
    if (m) {
      return cell("value", "CoinGecko token page", `Token ID ${m.tokenId}`, "CoinGecko", { href: `https://www.coingecko.com/en/coins/${m.tokenId}` });
    }
    if (ctx.kind === "loading") return cell("loading", null, "Checking CoinGecko…", null);
    if (ctx.kind === "unavailable") return cell("unavailable-from-source", null, ctx.reason, "CoinGecko");
    return cell("not-available", null, ctx.kind === "not-integrated" ? NOT_INTEGRATED_NOTE : unmatchedNote(ctx.view), null);
  });
  // What the issuer's documents and the token's settings say (catalogue/issuer-facts.ts).
  row("information", "what-you-hold", "What you hold", null, (p) => cell("value", issuerFacts(p).whatYouHold, null, "Research"));
  row("information", "who-can-buy", "Who can buy", "What the issuer says. It is not a decision about you.", (p) => {
    const who = whoCanBuy(issuerFacts(p));
    return cell("value", who.summary, who.professionals, "Research");
  });
  row("information", "issuer-controls", "Issuer controls", null, (p) => {
    const powers = mainPowers(issuerFacts(p));
    return powers ? cell("value", powers, null, "Research") : cell("not-available", null, "None recorded.", null);
  });
  row("information", "selling", "Selling and redeeming", null, (p) => cell("value", issuerFacts(p).sellingAndRedeeming, null, "Research"));

  const groups: CompareGroup[] = (
    [
      ["identity", "Identity"],
      ["market", "Market data"],
      ["venues", "Trading venues"],
      ["information", "Information"],
    ] as const
  )
    .filter(([key]) => rows[key].length > 0)
    .map(([key, label]) => ({ key, label, rows: rows[key] }));

  return {
    assetId: asset.id,
    assetName: asset.name,
    priceNote: asset.priceNote ?? null,
    liveState: live === null ? "loading" : live.state,
    liveFetchedAt: live && (live.state === "live" || live.state === "stale") ? live.fetchedAt : null,
    liveFailure: live && (live.state === "stale" || live.state === "unavailable") ? describeFailure(live.reason) : null,
    venueState: venues === null ? "loading" : venues.state,
    venuesFetchedAt: venues && (venues.state === "live" || venues.state === "stale") ? venues.fetchedAt : null,
    venuesTruncated: Boolean(venues && (venues.state === "live" || venues.state === "stale") && venues.truncated),
    products: products.map((p) => ({ id: p.id, symbol: p.symbol, issuer: p.issuer, listed: isListed(p) })),
    groups,
  };
}

/** Assets offered by the Compare asset switcher, with how many Solana products each has. */
export interface CompareAssetOption {
  id: string;
  name: string;
  ticker: string;
  category: string;
  productCount: number;
}

export function compareAssetOptions(
  assets: readonly UnderlyingAsset[],
  products: readonly TokenisedProduct[],
): CompareAssetOption[] {
  return assets.map((a) => ({
    id: a.id,
    name: a.name,
    ticker: a.ticker,
    category: CATEGORY_LABELS[a.category],
    productCount: products.filter((p) => p.assetId === a.id).length,
  }));
}
