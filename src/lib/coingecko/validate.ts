/**
 * Runtime validation of CoinGecko responses into application-owned types.
 * Only fields the app uses are read. Shapes follow the official OpenAPI docs
 * and were checked against live Analyst responses on 2026-12-09:
 * - GET /rwas/{id}?tokens=true   (https://docs.coingecko.com/reference/rwas-id)
 * - GET /coins/markets           (https://docs.coingecko.com/reference/coins-markets)
 * - GET /rwas/{id}/tickers       (https://docs.coingecko.com/reference/rwas-id-tickers)
 *
 * Validators throw MalformedResponseError when a required field is missing or
 * has the wrong type. Optional numeric fields become null, never 0.
 */

import type { SolanaMarket, SolanaPool } from "@/lib/trade/solana-market";

export class MalformedResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MalformedResponseError";
  }
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireString(record: JsonRecord, field: string, where: string): string {
  const value = record[field];
  if (typeof value !== "string" || value === "") {
    throw new MalformedResponseError(`${where}: "${field}" must be a non-empty string`);
  }
  return value;
}

function optionalString(record: JsonRecord, field: string): string | null {
  const value = record[field];
  return typeof value === "string" && value !== "" ? value : null;
}

function optionalNumber(record: JsonRecord, field: string): number | null {
  const value = record[field];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function optionalTimestamp(record: JsonRecord, field: string): string | null {
  const value = optionalString(record, field);
  return value !== null && !Number.isNaN(Date.parse(value)) ? value : null;
}

// ---------- /rwas/{id}?tokens=true ----------

export interface RwaToken {
  /** CoinGecko token ID; also a coin ID usable with /coins endpoints. */
  id: string;
  symbol: string;
  name: string;
  /** Asset platform ID -> contract address, exactly as returned. */
  platforms: Record<string, string>;
  issuer: { id: string; name: string } | null;
}

export interface RwaDetail {
  id: string;
  symbol: string;
  name: string;
  assetType: string;
  lastUpdated: string | null;
  tokens: RwaToken[];
  /** Token entries dropped because they lacked required fields. */
  invalidTokenCount: number;
}

function parseRwaToken(value: unknown): RwaToken | null {
  if (!isRecord(value)) return null;
  const id = optionalString(value, "id");
  const symbol = optionalString(value, "symbol");
  const name = optionalString(value, "name");
  if (!id || !symbol || !name) return null;

  const platforms: Record<string, string> = {};
  if (isRecord(value.platforms)) {
    for (const [platform, address] of Object.entries(value.platforms)) {
      if (typeof address === "string" && address !== "") platforms[platform] = address;
    }
  }

  let issuer: RwaToken["issuer"] = null;
  if (isRecord(value.issuer_details)) {
    const issuerId = optionalString(value.issuer_details, "id");
    const issuerName = optionalString(value.issuer_details, "name");
    if (issuerId && issuerName) issuer = { id: issuerId, name: issuerName };
  }

  return { id, symbol, name, platforms, issuer };
}

export function parseRwaDetail(json: unknown): RwaDetail {
  if (!isRecord(json)) throw new MalformedResponseError("RWA detail: expected an object");
  const where = "RWA detail";
  if (!Array.isArray(json.tokens)) {
    throw new MalformedResponseError(`${where}: "tokens" must be an array (request tokens=true)`);
  }
  const tokens: RwaToken[] = [];
  let invalidTokenCount = 0;
  for (const raw of json.tokens) {
    const token = parseRwaToken(raw);
    if (token) tokens.push(token);
    else invalidTokenCount += 1;
  }
  return {
    id: requireString(json, "id", where),
    symbol: requireString(json, "symbol", where),
    name: requireString(json, "name", where),
    assetType: requireString(json, "asset_type", where),
    lastUpdated: optionalTimestamp(json, "last_updated"),
    tokens,
    invalidTokenCount,
  };
}

// ---------- /coins/markets ----------

/** Per-token market snapshot in USD. Covers the token on every network CoinGecko tracks. */
export interface CoinMarket {
  id: string;
  symbol: string;
  name: string;
  currentPrice: number | null;
  marketCap: number | null;
  totalVolume: number | null;
  high24h: number | null;
  low24h: number | null;
  priceChangePercentage24h: number | null;
  lastUpdated: string | null;
}

export function parseCoinMarkets(json: unknown): CoinMarket[] {
  if (!Array.isArray(json)) throw new MalformedResponseError("Coin markets: expected an array");
  return json.map((item, index) => {
    if (!isRecord(item)) {
      throw new MalformedResponseError(`Coin markets[${index}]: expected an object`);
    }
    const where = `Coin markets[${index}]`;
    return {
      id: requireString(item, "id", where),
      symbol: requireString(item, "symbol", where),
      name: requireString(item, "name", where),
      currentPrice: optionalNumber(item, "current_price"),
      marketCap: optionalNumber(item, "market_cap"),
      totalVolume: optionalNumber(item, "total_volume"),
      high24h: optionalNumber(item, "high_24h"),
      low24h: optionalNumber(item, "low_24h"),
      priceChangePercentage24h: optionalNumber(item, "price_change_percentage_24h"),
      lastUpdated: optionalTimestamp(item, "last_updated"),
    };
  });
}

// ---------- /rwas/markets ----------
// https://docs.coingecko.com/reference/rwas-markets

/** Combined market data of every token tracking one asset, in USD. Not the asset's own spot price. */
export interface RwaMarket {
  id: string;
  currentPrice: number | null;
  priceChangePercentage24h: number | null;
  lastUpdated: string | null;
}

export function parseRwaMarkets(json: unknown): RwaMarket[] {
  if (!Array.isArray(json)) throw new MalformedResponseError("RWA markets: expected an array");
  return json.map((item, index) => {
    const where = `RWA markets[${index}]`;
    if (!isRecord(item)) throw new MalformedResponseError(`${where}: expected an object`);
    const market = isRecord(item.tokenized_market_data) ? item.tokenized_market_data : {};
    return {
      id: requireString(item, "id", where),
      currentPrice: optionalNumber(market, "current_price"),
      priceChangePercentage24h: optionalNumber(market, "price_change_percentage_24h"),
      lastUpdated: optionalTimestamp(market, "last_updated"),
    };
  });
}

// ---------- /rwas/{id}/tickers ----------
// https://docs.coingecko.com/reference/rwas-id-tickers

function optionalBoolean(record: JsonRecord, field: string): boolean | null {
  const value = record[field];
  return typeof value === "boolean" ? value : null;
}

/**
 * One market (venue + trading pair) for one token. `coinId` is the token's
 * CoinGecko ID, the only field used to attribute a ticker to a product.
 * Venue rows carry no network field, so they cover every network and
 * centralised exchange CoinGecko tracks for the token.
 */
export interface RwaTicker {
  coinId: string;
  venueId: string;
  venueName: string;
  /** Pair symbols as returned with dex_pair_format=symbol, e.g. "AAPLX". */
  base: string;
  target: string;
  lastUsd: number | null;
  volumeUsd: number | null;
  bidAskSpreadPercentage: number | null;
  /** Order book depth: USD needed to move the price 2% up / down. */
  costToMoveUpUsd: number | null;
  costToMoveDownUsd: number | null;
  lastTradedAt: string | null;
  /** CoinGecko's own flags, shown as returned. Null if not returned. */
  isStale: boolean | null;
  isAnomaly: boolean | null;
  tradeUrl: string | null;
}

export interface RwaTickersPage {
  name: string;
  tickers: RwaTicker[];
  /** Ticker entries dropped because they lacked required fields. */
  invalidTickerCount: number;
}

function convertedUsd(record: JsonRecord, field: string): number | null {
  const value = record[field];
  return isRecord(value) ? optionalNumber(value, "usd") : null;
}

function parseRwaTicker(value: unknown): RwaTicker | null {
  if (!isRecord(value) || !isRecord(value.market)) return null;
  const coinId = optionalString(value, "coin_id");
  const venueId = optionalString(value.market, "identifier");
  const venueName = optionalString(value.market, "name");
  const base = optionalString(value, "base");
  const target = optionalString(value, "target");
  if (!coinId || !venueId || !venueName || !base || !target) return null;
  const tradeUrl = optionalString(value, "trade_url");
  return {
    coinId,
    venueId,
    venueName,
    base,
    target,
    lastUsd: convertedUsd(value, "converted_last"),
    volumeUsd: convertedUsd(value, "converted_volume"),
    bidAskSpreadPercentage: optionalNumber(value, "bid_ask_spread_percentage"),
    costToMoveUpUsd: optionalNumber(value, "cost_to_move_up_usd"),
    costToMoveDownUsd: optionalNumber(value, "cost_to_move_down_usd"),
    lastTradedAt: optionalTimestamp(value, "last_traded_at"),
    isStale: optionalBoolean(value, "is_stale"),
    isAnomaly: optionalBoolean(value, "is_anomaly"),
    tradeUrl: tradeUrl && /^https:\/\//.test(tradeUrl) ? tradeUrl : null,
  };
}

export function parseRwaTickers(json: unknown): RwaTickersPage {
  if (!isRecord(json)) throw new MalformedResponseError("RWA tickers: expected an object");
  if (!Array.isArray(json.tickers)) {
    throw new MalformedResponseError('RWA tickers: "tickers" must be an array');
  }
  const tickers: RwaTicker[] = [];
  let invalidTickerCount = 0;
  for (const raw of json.tickers) {
    const ticker = parseRwaTicker(raw);
    if (ticker) tickers.push(ticker);
    else invalidTickerCount += 1;
  }
  return { name: requireString(json, "name", "RWA tickers"), tickers, invalidTickerCount };
}

// ---------- /onchain/networks/solana/tokens/{mint}/pools ----------

function decimalText(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+(\.\d+)?(e[+-]?\d+)?$/i.test(value)) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function relationshipId(relationships: unknown, name: string): string | null {
  const entry = isRecord(relationships) ? relationships[name] : null;
  const data = isRecord(entry) ? entry.data : null;
  return isRecord(data) ? optionalString(data, "id") : null;
}

/**
 * Solana pools trading one mint (shape checked live on 2026-12-14). Pools
 * that do not contain this exact mint are dropped. Amounts arrive as decimal
 * strings; missing or unreadable ones become null, never 0.
 */
export function parseTokenPools(json: unknown, mint: string): SolanaMarket {
  if (!isRecord(json) || !Array.isArray(json.data)) throw new MalformedResponseError('pools: "data" must be an array');
  const token = `solana_${mint}`;
  const pools = new Map<string, SolanaPool>();
  for (const item of json.data) {
    if (!isRecord(item) || !isRecord(item.attributes)) continue;
    const a = item.attributes;
    const address = optionalString(a, "address");
    const venue = relationshipId(item.relationships, "dex");
    const holdsToken = relationshipId(item.relationships, "base_token") === token || relationshipId(item.relationships, "quote_token") === token;
    if (!address || !venue || !holdsToken || pools.has(address)) continue;
    pools.set(address, {
      address,
      venue,
      liquidityUsd: decimalText(a.reserve_in_usd),
      volume24hUsd: isRecord(a.volume_usd) ? decimalText(a.volume_usd.h24) : null,
      priceUsd: decimalText(a.token_price_usd),
    });
  }
  return { mint, pools: [...pools.values()] };
}
