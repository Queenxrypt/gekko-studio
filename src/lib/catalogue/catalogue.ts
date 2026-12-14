import type { TokenisedProduct, UnderlyingAsset } from "./types";

/**
 * Every recorded product. NOT live CoinGecko data and NOT demonstration data.
 *
 * Recording rule (PRODUCT_SPEC.md §6.1): a product is recorded here when it
 * passes all four checks: CoinGecko lists its exact Solana address under the
 * asset with a named issuer; the address is an initialised token mint with
 * supply above zero; it is not in an excluded category; and the evidence is
 * recorded. Which recorded products appear in Discover is a separate, stricter
 * decision in status.ts. One listed product is enough to show an asset.
 *
 * Scope: the 17 assets below are the initial catalogue scope, chosen as
 * familiar, actively traded examples. They are not every qualifying asset.
 * Other assets with Solana tokens are candidates for future research, not
 * ineligible.
 *
 * Evidence for every product (issuer, CoinGecko IDs, full mint, token program,
 * decimals, extensions, source and date) is in
 * docs/research/catalogue-evidence-2026-12-13.json, produced by
 * scripts/catalogue-evidence.mjs. catalogue.test.ts checks this file against it.
 *
 * Passing these checks says nothing about issuer terms, user eligibility or
 * purchase: every product stays blocked by the purchase checks (G1-G6).
 *
 * Asset identity lines and exchanges are public facts entered by hand (CoinGecko
 * returns the name and ticker only). This file is browser-safe: identifiers
 * only. Live API access lives in live.server.ts.
 */

export const EVIDENCE_FILE = "docs/research/catalogue-evidence-2026-12-13.json";

/**
 * Issuer display names. The original Apple mapping (8 December) used the short
 * names "Ondo" and "Backpack"; every product from those issuers uses the same
 * name so one issuer is never split into two groups. Every other issuer name
 * is CoinGecko's, exactly as recorded in the evidence. Matching never uses the
 * name: the live check compares the Solana address, token ID and issuer ID.
 */
export const ISSUER_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  "Ondo Finance": "Ondo",
  "Backpack Securities": "Backpack",
};

export const MAPPING_SOURCE =
  "Project research mapping (PRODUCT_SPEC.md §9.2), from CoinGecko RWA product data";

/** When the four Apple products were first recorded (unchanged). */
export const MAPPING_RECORDED_ON = "2026-12-08";

/**
 * CoinGecko IDs for the Apple products were read from GET /rwas/apple?tokens=true
 * on this date. Every live request repeats the exact-mint check.
 */
export const COINGECKO_IDS_RECORDED_ON = "2026-12-09";

export const EVIDENCE_SOURCE = `CoinGecko RWA data and a Solana onchain read (${EVIDENCE_FILE})`;
export const EVIDENCE_RECORDED_ON = "2026-12-13";

/** Gold tokens can represent different amounts of gold, so their prices are not directly comparable. */
const GOLD_PRICE_NOTE =
  "Each gold token is priced per token, and different tokens can represent different amounts of gold. Compare prices with care.";

/** Stocks, then ETFs, then commodities, each alphabetical by name. */
export const UNDERLYING_ASSETS: readonly UnderlyingAsset[] = [
  stock("amd", "Advanced Micro Devices", "Advanced Micro Devices, Inc. common stock", "AMD", "Nasdaq", "Designs processors and graphics chips for computers, consoles and data centres."),
  stock("alphabet-class-a", "Alphabet Class A", "Alphabet Inc. Class A common stock", "GOOGL", "Nasdaq", "The parent company of Google and YouTube."),
  stock("amazon", "Amazon", "Amazon.com, Inc. common stock", "AMZN", "Nasdaq", "Online shopping, cloud computing and streaming."),
  stock("apple", "Apple", "Apple Inc. common stock", "AAPL", "Nasdaq", "Makes the iPhone, Mac and related services."),
  stock("broadcom", "Broadcom", "Broadcom Inc. common stock", "AVGO", "Nasdaq", "Makes chips and software for networks and data centres."),
  stock("circle-internet-group", "Circle Internet Group", "Circle Internet Group, Inc. Class A common stock", "CRCL", "NYSE", "The company behind the USDC stablecoin."),
  stock("coinbase", "Coinbase", "Coinbase Global, Inc. Class A common stock", "COIN", "Nasdaq", "Runs one of the largest US crypto exchanges."),
  stock("meta-platforms", "Meta Platforms", "Meta Platforms, Inc. Class A common stock", "META", "Nasdaq", "Owns Facebook, Instagram and WhatsApp."),
  stock("microsoft", "Microsoft", "Microsoft Corporation common stock", "MSFT", "Nasdaq", "Makes Windows, Office and the Azure cloud."),
  stock("nvidia", "NVIDIA", "NVIDIA Corporation common stock", "NVDA", "Nasdaq", "Designs chips used for AI, gaming and data centres."),
  stock("palantir-technologies", "Palantir Technologies", "Palantir Technologies Inc. Class A common stock", "PLTR", "Nasdaq", "Builds data analysis software for governments and companies."),
  stock("microstrategy", "Strategy", "Strategy Inc (formerly MicroStrategy) Class A common stock", "MSTR", "Nasdaq", "A software company best known for holding bitcoin."),
  stock("tesla", "Tesla", "Tesla, Inc. common stock", "TSLA", "Nasdaq", "Makes electric cars and energy storage."),
  etf("invesco-qqq-etf", "Invesco QQQ ETF", "Invesco QQQ Trust, Series 1, an exchange-traded fund", "QQQ", "Nasdaq", "A fund that follows the 100 largest non-financial companies on Nasdaq."),
  etf("spdr-gold-shares", "SPDR Gold Shares", "SPDR Gold Trust shares, an exchange-traded fund", "GLD", "NYSE Arca", "A fund that holds gold and follows its price."),
  etf("spdr-s-p-500-etf-trust", "SPDR S&P 500 ETF Trust", "SPDR S&P 500 ETF Trust, an exchange-traded fund", "SPY", "NYSE Arca", "A fund that follows 500 of the largest US companies."),
  {
    id: "gold",
    name: "Gold",
    identity: "Gold, the physical commodity",
    description: "The precious metal, traded by weight around the world.",
    ticker: "XAU",
    tickerContext: "ISO 4217 code",
    category: "commodities",
    coingecko: { rwaId: "gold" },
    priceNote: GOLD_PRICE_NOTE,
  },
];

function stock(id: string, name: string, identity: string, ticker: string, exchange: string, description: string): UnderlyingAsset {
  return { id, name, identity, description, ticker, tickerContext: exchange, category: "stocks", coingecko: { rwaId: id } };
}

function etf(id: string, name: string, identity: string, ticker: string, exchange: string, description: string): UnderlyingAsset {
  return { id, name, identity, description, ticker, tickerContext: exchange, category: "etfs", coingecko: { rwaId: id } };
}

/** The four Apple products: mapping recorded on 8 December 2026, IDs unchanged. */
function apple(id: string, symbol: string, issuer: string, mint: string, tokenId: string, issuerId: string): TokenisedProduct {
  return {
    id,
    assetId: "apple",
    symbol,
    issuer,
    network: "solana",
    mint,
    mapping: { status: "research-candidate", source: MAPPING_SOURCE, recordedOn: MAPPING_RECORDED_ON },
    coingecko: { tokenId, issuerId, recordedOn: COINGECKO_IDS_RECORDED_ON },
  };
}

/** Products recorded from the 13 December 2026 evidence. */
function researched(
  id: string,
  assetId: string,
  symbol: string,
  issuer: string,
  mint: string,
  tokenId: string,
  issuerId: string,
): TokenisedProduct {
  return {
    id,
    assetId,
    symbol,
    issuer,
    network: "solana",
    mint,
    mapping: { status: "research-candidate", source: EVIDENCE_SOURCE, recordedOn: EVIDENCE_RECORDED_ON },
    coingecko: { tokenId, issuerId, recordedOn: EVIDENCE_RECORDED_ON },
  };
}

/** Products grouped by asset in catalogue order; issuers in a fixed order (not ranked). */
export const TOKENISED_PRODUCTS: readonly TokenisedProduct[] = [
  // Advanced Micro Devices
  researched("amd-xstocks-amdx", "amd", "AMDx", "xStocks", "XsXcJ6GZ9kVnjqGsjBnktRcuwMBmvKWh8S93RefZ1rF", "amd-xstock", "xstocks-ecosystem"),
  researched("amd-ondo-amdon", "amd", "AMDon", "Ondo", "14diAn5z8kjrKwSC8WLqvBqqe5YmihJhjxRxd8Z6ondo", "amd-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("amd-backpack-amd", "amd", "AMD", "Backpack", "AMD8XwJXgQ9WV45Wyj9yFLejxzf2J6VM1PJY8bJEjeES", "advanced-micro-devices-backpack-securities", "backpack-securities-ecosystem"),
  // Alphabet Class A
  researched("alphabet-class-a-xstocks-googlx", "alphabet-class-a", "GOOGLx", "xStocks", "XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN", "alphabet-xstock", "xstocks-ecosystem"),
  researched("alphabet-class-a-ondo-googlon", "alphabet-class-a", "GOOGLon", "Ondo", "bbahNA5vT9WJeYft8tALrH1LXWffjwqVoUbqYa1ondo", "alphabet-class-a-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("alphabet-class-a-backpack-googl", "alphabet-class-a", "GOOGL", "Backpack", "GooGLMvZtJZXHdNZy95RUrAMCCKxV6ghK3qE5ddBgVm5", "alphabet-backpack-securities", "backpack-securities-ecosystem"),
  researched("alphabet-class-a-securitize-googl", "alphabet-class-a", "GOOGL", "Securitize", "2qXFRgxeYUkc19JBAzRvZZReAhVTWFd31m9qM2C3a2GK", "alphabet-class-a-securitize-tokenized-stock", "securitize-ecosystem"),
  // Amazon
  researched("amazon-xstocks-amznx", "amazon", "AMZNx", "xStocks", "Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg", "amazon-xstock", "xstocks-ecosystem"),
  researched("amazon-ondo-amznon", "amazon", "AMZNon", "Ondo", "14Tqdo8V1FhzKsE3W2pFsZCzYPQxxupXRcqw9jv6ondo", "amazon-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("amazon-backpack-amzn", "amazon", "AMZN", "Backpack", "AMZNw7cwU9L9c7ewZXxTws2PwQYxBGm2Rxg3FLDBJz9B", "amazon-backpack-securities", "backpack-securities-ecosystem"),
  researched("amazon-securitize-amzn", "amazon", "AMZN", "Securitize", "8kVtvtb8cj512xeweEchkNVUccvcXq2Yo7CvDPZpytBP", "amazon-securitize-tokenized-stock", "securitize-ecosystem"),
  // Apple
  apple("apple-xstocks-aaplx", "AAPLx", "xStocks", "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", "apple-xstock", "xstocks-ecosystem"),
  apple("apple-ondo-aaplon", "AAPLon", "Ondo", "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo", "apple-ondo-tokenized-stock", "ondo-tokenized-assets"),
  apple("apple-backpack-aapl", "AAPL", "Backpack", "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8", "apple-backpack-securities", "backpack-securities-ecosystem"),
  apple("apple-securitize-aapl", "AAPL", "Securitize", "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD", "apple-securitize-tokenized-stock", "securitize-ecosystem"),
  // Broadcom
  researched("broadcom-xstocks-avgox", "broadcom", "AVGOx", "xStocks", "XsgSaSvNSqLTtFuyWPBhK9196Xb9Bbdyjj4fH3cPJGo", "broadcom-xstock", "xstocks-ecosystem"),
  researched("broadcom-ondo-avgoon", "broadcom", "AVGOon", "Ondo", "1FWZtdWN7y38BSXGzbs8D6Shk88oL9atDNgbVz9ondo", "broadcom-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("broadcom-backpack-avgo", "broadcom", "AVGO", "Backpack", "AVGoo4BQGsEfAmu4HU2deZTaTmLoqB3q3EzKXqAANGYD", "broadcom-backpack-securities", "backpack-securities-ecosystem"),
  // Circle Internet Group
  researched("circle-internet-group-xstocks-crclx", "circle-internet-group", "CRCLx", "xStocks", "XsueG8BtpquVJX9LVLLEGuViXUungE6WmK5YZ3p3bd1", "circle-xstock", "xstocks-ecosystem"),
  researched("circle-internet-group-ondo-crclon", "circle-internet-group", "CRCLon", "Ondo", "6xHEyem9hmkGtVq6XGCiQUGpPsHBaoYuYdFNZa5ondo", "circle-internet-group-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("circle-internet-group-securitize-crcl", "circle-internet-group", "CRCL", "Securitize", "8NxJNxfZKW2ST1ZmNbthRoHbXB9yB4Gi7V7vVV3KH38h", "circle-internet-group-securitize-tokenized-stock", "securitize-ecosystem"),
  // Coinbase
  researched("coinbase-xstocks-coinx", "coinbase", "COINx", "xStocks", "Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu", "coinbase-xstock", "xstocks-ecosystem"),
  researched("coinbase-ondo-coinon", "coinbase", "COINon", "Ondo", "5u6KDiNJXxX4rGMfYT4BApZQC5CuDNrG6MHkwp1ondo", "coinbase-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("coinbase-backpack-coin", "coinbase", "COIN", "Backpack", "CoiNzDC8qN2NiBy4ExBPHyVRFNq8J3Pvubq4HurSiVNq", "coinbase-global-backpack-securities", "backpack-securities-ecosystem"),
  // Meta Platforms
  researched("meta-platforms-xstocks-metax", "meta-platforms", "METAx", "xStocks", "Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu", "meta-xstock", "xstocks-ecosystem"),
  researched("meta-platforms-ondo-metaon", "meta-platforms", "METAon", "Ondo", "fDxs5y12E7x7jBwCKBXGqt71uJmCWsAQ3Srkte6ondo", "meta-platforms-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("meta-platforms-backpack-meta", "meta-platforms", "META", "Backpack", "METAaH6MMZZgy2CTEJq3QdNi7AFVTV3NxHFBfFgLEDd", "meta-platforms-backpack-securities", "backpack-securities-ecosystem"),
  researched("meta-platforms-securitize-meta", "meta-platforms", "META", "Securitize", "3jVWyof7Ks14Kpd4GmKk6c8ktErxPMEwD9XR2VfJKeu1", "meta-platforms-securitize-tokenized-stock", "securitize-ecosystem"),
  // Microsoft
  researched("microsoft-xstocks-msftx", "microsoft", "MSFTx", "xStocks", "XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX", "microsoft-xstock", "xstocks-ecosystem"),
  researched("microsoft-ondo-msfton", "microsoft", "MSFTon", "Ondo", "FRmH6iRkMr33DLG6zVLR7EM4LojBFAuq6NtFzG6ondo", "microsoft-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("microsoft-securitize-msft", "microsoft", "MSFT", "Securitize", "6V4gLu7aC63e6CTEJXu71wtx5FMrZ3FQoST7UXXqgPuQ", "microsoft-securitize-tokenized-stock", "securitize-ecosystem"),
  // Nvidia
  researched("nvidia-xstocks-nvdax", "nvidia", "NVDAx", "xStocks", "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh", "nvidia-xstock", "xstocks-ecosystem"),
  researched("nvidia-ondo-nvdaon", "nvidia", "NVDAon", "Ondo", "gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo", "nvidia-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("nvidia-backpack-nvda", "nvidia", "NVDA", "Backpack", "NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv", "nvidia-backpack-securities", "backpack-securities-ecosystem"),
  researched("nvidia-securitize-nvda", "nvidia", "NVDA", "Securitize", "6yqHep7MGiy3tTkQv54BkjiATGdVszWZCp36j1VPCsF3", "nvdia-securitize-tokenized-stock", "securitize-ecosystem"),
  // Palantir Technologies
  researched("palantir-technologies-xstocks-pltrx", "palantir-technologies", "PLTRx", "xStocks", "XsoBhf2ufR8fTyNSjqfU71DYGaE6Z3SUGAidpzriAA4", "palantir-xstock", "xstocks-ecosystem"),
  researched("palantir-technologies-ondo-pltron", "palantir-technologies", "PLTRon", "Ondo", "HfsnTS5qtdStwec9DfBrunRqnAMYMMz1kjv9Hu9ondo", "palantir-technologies-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("palantir-technologies-backpack-pltr", "palantir-technologies", "PLTR", "Backpack", "PLTRu9F7TDWqMePPuRSopGFm2tQbrYtiJsFpHQJjafF", "palantir-technologies-backpack-securities", "backpack-securities-ecosystem"),
  researched("palantir-technologies-securitize-pltr", "palantir-technologies", "PLTR", "Securitize", "hRhNSeHmMDuUntu44WSu5D25gy8R35ctw3UG3HeCHKi", "palantir-securitize-tokenized-stock", "securitize-ecosystem"),
  // Strategy
  researched("microstrategy-xstocks-mstrx", "microstrategy", "MSTRx", "xStocks", "XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ", "microstrategy-xstock", "xstocks-ecosystem"),
  researched("microstrategy-ondo-mstron", "microstrategy", "MSTRon", "Ondo", "FSz4ouiqXpHuGPcpacZfTzbMjScoj5FfzHkiyu2ondo", "microstrategy-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("microstrategy-backpack-mstr", "microstrategy", "MSTR", "Backpack", "MSTRdWXMeZxdE8osAQy3fA4rvTY5rgummDSMEx6U7Nz", "strategy-backpack-securities", "backpack-securities-ecosystem"),
  // Tesla
  researched("tesla-xstocks-tslax", "tesla", "TSLAx", "xStocks", "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB", "tesla-xstock", "xstocks-ecosystem"),
  researched("tesla-ondo-tslaon", "tesla", "TSLAon", "Ondo", "KeGv7bsfR4MheC1CkmnAVceoApjrkvBhHYjWb67ondo", "tesla-ondo-tokenized-stock", "ondo-tokenized-assets"),
  researched("tesla-backpack-tsla", "tesla", "TSLA", "Backpack", "TSLAqBbv4CNCnzWFeB7LmydAyEiNMJtve7DYKLpdK4S", "tesla-backpack-securities", "backpack-securities-ecosystem"),
  researched("tesla-securitize-tsla", "tesla", "TSLA", "Securitize", "HMgreFGFGZswE8L2zF2hNeWaSunwFAV93gWiTB9tjFUv", "tesla-securitize-tokenized-stock", "securitize-ecosystem"),
  // Invesco QQQ ETF
  researched("invesco-qqq-etf-xstocks-qqqx", "invesco-qqq-etf", "QQQx", "xStocks", "Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ", "nasdaq-xstock", "xstocks-ecosystem"),
  researched("invesco-qqq-etf-ondo-qqqon", "invesco-qqq-etf", "QQQon", "Ondo", "HrYNm6jTQ71LoFphjVKBTdAE4uja7WsmLG8VxB8ondo", "invesco-qqq-etf-ondo-tokenized-etf", "ondo-tokenized-assets"),
  researched("invesco-qqq-etf-backpack-qqq", "invesco-qqq-etf", "QQQ", "Backpack", "QQQvDYxG7g11Rr4rnaJqDddmP9ocH74YhE3mDaG37R9", "invesco-qqq-trust-backpack-securities", "backpack-securities-ecosystem"),
  // SPDR Gold Shares
  researched("spdr-gold-shares-xstocks-gldx", "spdr-gold-shares", "GLDx", "xStocks", "Xsv9hRk1z5ystj9MhnA7Lq4vjSsLwzL2nxrwmwtD3re", "gold-xstock", "xstocks-ecosystem"),
  researched("spdr-gold-shares-ondo-gldon", "spdr-gold-shares", "GLDon", "Ondo", "hWfiw4mcxT8rnNFkk6fsCQSxoxgZ9yVhB6tyeVcondo", "spdr-gold-shares-ondo-tokenized", "ondo-tokenized-assets"),
  // SPDR S&P 500 ETF Trust
  researched("spdr-s-p-500-etf-trust-xstocks-spyx", "spdr-s-p-500-etf-trust", "SPYx", "xStocks", "XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W", "sp500-xstock", "xstocks-ecosystem"),
  researched("spdr-s-p-500-etf-trust-ondo-spyon", "spdr-s-p-500-etf-trust", "SPYon", "Ondo", "k18WJUULWheRkSpSquYGdNNmtuE2Vbw1hpuUi92ondo", "spdr-s-p-500-etf-ondo-tokenized-etf", "ondo-tokenized-assets"),
  researched("spdr-s-p-500-etf-trust-backpack-spy", "spdr-s-p-500-etf-trust", "SPY", "Backpack", "SPYBo66VJPFjh1pXMb9Le53kDYWTK1zzYVDeVRWtsbi", "state-street-spdr-s-p-500-etf-trust-backpack-securities", "backpack-securities-ecosystem"),
  // Gold
  researched("gold-paxos-paxg", "gold", "PAXG", "Paxos Global", "5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW", "pax-gold", "paxos-ecosystem"),
  researched("gold-tether-xaut0", "gold", "XAUT0", "Tether", "AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P", "tether-gold-tokens", "tether-ecosystem"),
  researched("gold-matrixdock-xaum", "gold", "XAUM", "Matrixdock", "5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB", "matrixdock-gold", "matrixdock-ecosystem"),
  researched("gold-mks-pamp-dgld", "gold", "DGLD", "MKS PAMP", "dg1dmo6NZNagkwB6EAfUeaco6CFXFLRhb1KCrsqXTVz", "gold-token-sa-dgld-tokenized-gold", "mks-pamp-ecosystem"),
  researched("gold-vnx-vnxau", "gold", "VNXAU", "VNX", "9TPL8droGJ7jThsq4momaoz6uhTcvX2SeMqipoPmNa8R", "vnx-gold", "vnx-commodities-ag-ecosystem"),
];
