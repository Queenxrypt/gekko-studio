import type { TokenisedProduct, UnderlyingAsset } from "./types";

/**
 * Catalogue for Discover.
 *
 * This is NOT live CoinGecko data and NOT demonstration data.
 * - Underlying assets: the four assets approved for Discover. Identity,
 *   ticker and category are public facts about the traditional asset.
 * - Tokenised products: the curated research mapping recorded in
 *   PRODUCT_SPEC.md §9.2 (Apple only, December 8, 2026). Each entry is a
 *   research candidate: identified from CoinGecko product data during
 *   research, not re-checked live, not verified onchain by the app, and not
 *   approved for purchase.
 *
 * No other asset has a recorded Solana mapping yet, so NVIDIA, Tesla and Gold
 * have no products here. Do not add products, counts or issuers without a
 * sourced mapping.
 *
 * Live CoinGecko checks are enabled per asset through `coingecko.rwaId`
 * (Apple only for now). This file is browser-safe: it holds identifiers
 * only. Live API access lives in live.server.ts.
 */

export const MAPPING_SOURCE =
  "Project research mapping (PRODUCT_SPEC.md §9.2), from CoinGecko RWA product data";

export const MAPPING_RECORDED_ON = "2026-12-08";

/**
 * CoinGecko IDs below were read from GET /rwas/apple?tokens=true on this date.
 * They were accepted only because each token's returned Solana address
 * equalled the curated mint exactly and the issuer matched. Every live
 * request repeats that check.
 */
export const COINGECKO_IDS_RECORDED_ON = "2026-12-09";

export const UNDERLYING_ASSETS: readonly UnderlyingAsset[] = [
  {
    id: "apple",
    name: "Apple",
    identity: "Apple Inc. common stock",
    ticker: "AAPL",
    tickerContext: "Nasdaq",
    category: "stocks",
    coingecko: { rwaId: "apple" },
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    identity: "NVIDIA Corporation common stock",
    ticker: "NVDA",
    tickerContext: "Nasdaq",
    category: "stocks",
  },
  {
    id: "tesla",
    name: "Tesla",
    identity: "Tesla, Inc. common stock",
    ticker: "TSLA",
    tickerContext: "Nasdaq",
    category: "stocks",
  },
  {
    id: "gold",
    name: "Gold",
    identity: "Gold, the physical commodity",
    ticker: "XAU",
    tickerContext: "ISO 4217 code",
    category: "commodities",
  },
];

const research = {
  status: "research-candidate",
  source: MAPPING_SOURCE,
  recordedOn: MAPPING_RECORDED_ON,
} as const;

export const TOKENISED_PRODUCTS: readonly TokenisedProduct[] = [
  {
    id: "apple-xstocks-aaplx",
    assetId: "apple",
    symbol: "AAPLx",
    issuer: "xStocks",
    network: "solana",
    mint: "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
    mapping: research,
    coingecko: { tokenId: "apple-xstock", issuerId: "xstocks-ecosystem", recordedOn: COINGECKO_IDS_RECORDED_ON },
  },
  {
    id: "apple-ondo-aaplon",
    assetId: "apple",
    symbol: "AAPLon",
    issuer: "Ondo",
    network: "solana",
    mint: "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo",
    mapping: research,
    coingecko: { tokenId: "apple-ondo-tokenized-stock", issuerId: "ondo-tokenized-assets", recordedOn: COINGECKO_IDS_RECORDED_ON },
  },
  {
    id: "apple-backpack-aapl",
    assetId: "apple",
    symbol: "AAPL",
    issuer: "Backpack",
    network: "solana",
    mint: "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8",
    mapping: research,
    coingecko: { tokenId: "apple-backpack-securities", issuerId: "backpack-securities-ecosystem", recordedOn: COINGECKO_IDS_RECORDED_ON },
  },
  {
    id: "apple-securitize-aapl",
    assetId: "apple",
    symbol: "AAPL",
    issuer: "Securitize",
    network: "solana",
    mint: "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD",
    mapping: research,
    coingecko: { tokenId: "apple-securitize-tokenized-stock", issuerId: "securitize-ecosystem", recordedOn: COINGECKO_IDS_RECORDED_ON },
  },
];
