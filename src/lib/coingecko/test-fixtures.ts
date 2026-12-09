/**
 * TEST FIXTURE ONLY. Never import from application code.
 * Trimmed copies of real CoinGecko Analyst responses recorded on 2026-12-09:
 * - GET /rwas/apple?tokens=true (6 of 13 tokens kept: the 4 Solana tokens + 2 others)
 * - GET /coins/markets?vs_currency=usd&ids=<the 4 Solana token ids>&precision=full (image removed)
 * Values are a historical snapshot used to test parsing and matching logic.
 */

export const RWA_APPLE_RESPONSE = {
  "id": "apple",
  "symbol": "aapl",
  "name": "Apple",
  "asset_type": "stock",
  "web_slug": "apple",
  "tokens": [
    {
      "id": "apple-xstock",
      "symbol": "aaplx",
      "name": "Apple xStock",
      "platforms": {
        "arbitrum-one": "0x9d275685dc284c8eb1c79f6aba7a63dc75ec890a",
        "the-open-network": "EQDsjAwfKo-6FVZv2EYt-1CaZTY_ZL-pfkSId6jeQchNwmdo",
        "ethereum": "0x9d275685dc284c8eb1c79f6aba7a63dc75ec890a",
        "mantle": "0x9d275685dc284c8eb1c79f6aba7a63dc75ec890a",
        "binance-smart-chain": "0x9d275685dc284c8eb1c79f6aba7a63dc75ec890a",
        "solana": "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp"
      },
      "issuer_details": {
        "id": "xstocks-ecosystem",
        "name": "xStocks"
      }
    },
    {
      "id": "apple-ondo-tokenized-stock",
      "symbol": "aaplon",
      "name": "Apple (Ondo Tokenized Stock)",
      "platforms": {
        "ethereum": "0x14c3abf95cb9c93a8b82c1cdcb76d72cb87b2d4c",
        "binance-smart-chain": "0x390a684ef9cade28a7ad0dfa61ab1eb3842618c4",
        "hyperevm": "0x81db0df77669b3be563e7a0591685a2c8c3ee1c5",
        "robinhood": "0x9bf86418caf2b7a939603d6c24219a77bf7f9b33",
        "solana": "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo"
      },
      "issuer_details": {
        "id": "ondo-tokenized-assets",
        "name": "Ondo Finance"
      }
    },
    {
      "id": "apple-coinbase-tokenized-stock",
      "symbol": "aaplc",
      "name": "Apple (Coinbase Tokenized Stock)",
      "platforms": {
        "base": "0xb200000000000000000000c2e324d24d7eecd1fb"
      },
      "issuer_details": {
        "id": "coinbase-ecosystem",
        "name": "Coinbase"
      }
    },
    {
      "id": "apple-dinari-tokenized-stock",
      "symbol": "aapl",
      "name": "Apple (Dinari Tokenized Stock)",
      "platforms": {
        "ethereum": "0x68e670d2f9b792f034a1826cf4a8f180c9952cb6",
        "base": "0x41f7a63713e76c0ab800be03bae9f17b8a356348",
        "arbitrum-one": "0xce38e140fc3982a6bcebc37b040913ef2cd6c5a7",
        "avalanche": "0xb6b0149009eb78239213b97a960b5c793c03373b",
        "hyperevm": "0xb6b0149009eb78239213b97a960b5c793c03373b"
      },
      "issuer_details": {
        "id": "dinari-ecosystem",
        "name": "Dinari"
      }
    },
    {
      "id": "apple-backpack-securities",
      "symbol": "aapl",
      "name": "Apple (Backpack Securities)",
      "platforms": {
        "solana": "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8"
      },
      "issuer_details": {
        "id": "backpack-securities-ecosystem",
        "name": "Backpack Securities"
      }
    },
    {
      "id": "apple-securitize-tokenized-stock",
      "symbol": "aapl",
      "name": "Apple (Securitize Tokenized Stock)",
      "platforms": {
        "solana": "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD"
      },
      "issuer_details": {
        "id": "securitize-ecosystem",
        "name": "Securitize"
      }
    }
  ],
  "last_updated": "2026-12-09T14:28:50Z"
} as const;

export const COIN_MARKETS_APPLE_RESPONSE = [
  {
    "id": "apple-xstock",
    "symbol": "aaplx",
    "name": "Apple xStock",
    "current_price": 353.8157103667677,
    "market_cap": 12778342,
    "market_cap_rank": 908,
    "fully_diluted_valuation": 236214476,
    "total_volume": 4602029,
    "high_24h": 354.89,
    "low_24h": 350.88,
    "price_change_24h": 2.4,
    "price_change_percentage_24h": 0.68297,
    "market_cap_change_24h": -62736.78710738383,
    "market_cap_change_percentage_24h": -0.48856,
    "circulating_supply": 36116.021815436194,
    "total_supply": 667623.9399352222,
    "max_supply": null,
    "ath": 361.55,
    "ath_change_percentage": -2.13966,
    "ath_date": "2026-11-29T16:38:30.000Z",
    "atl": 201.64,
    "atl_change_percentage": 75.47103,
    "atl_date": "2025-08-01T09:18:47.000Z",
    "roi": null,
    "last_updated": "2026-12-09T14:29:56.000Z"
  },
  {
    "id": "apple-ondo-tokenized-stock",
    "symbol": "aaplon",
    "name": "Apple (Ondo Tokenized Stock)",
    "current_price": 353.5867465084636,
    "market_cap": 7361907,
    "market_cap_rank": 1229,
    "fully_diluted_valuation": 7361907,
    "total_volume": 1210961,
    "high_24h": 354.65,
    "low_24h": 350.45,
    "price_change_24h": 3.28,
    "price_change_percentage_24h": 0.93599,
    "market_cap_change_24h": 96191,
    "market_cap_change_percentage_24h": 1.3239,
    "circulating_supply": 20818.171950133023,
    "total_supply": 20818.171950133023,
    "max_supply": null,
    "ath": 361.33,
    "ath_change_percentage": -2.14192,
    "ath_date": "2026-11-30T02:05:50.000Z",
    "atl": 226.42,
    "atl_change_percentage": 56.16333,
    "atl_date": "2025-09-10T11:44:27.000Z",
    "roi": null,
    "last_updated": "2026-12-09T14:29:56.000Z"
  },
  {
    "id": "apple-backpack-securities",
    "symbol": "aapl",
    "name": "Apple (Backpack Securities)",
    "current_price": 354.0468187337307,
    "market_cap": 122894,
    "market_cap_rank": 5074,
    "fully_diluted_valuation": 122894,
    "total_volume": 28195,
    "high_24h": 354.42,
    "low_24h": 350.07,
    "price_change_24h": 3.4,
    "price_change_percentage_24h": 0.9699,
    "market_cap_change_24h": 440.31,
    "market_cap_change_percentage_24h": 0.35958,
    "circulating_supply": 347.114826,
    "total_supply": 347.114826,
    "max_supply": null,
    "ath": 360.68,
    "ath_change_percentage": -1.83821,
    "ath_date": "2026-11-15T23:09:50.000Z",
    "atl": 322.03,
    "atl_change_percentage": 9.94232,
    "atl_date": "2026-11-03T09:56:40.000Z",
    "roi": null,
    "last_updated": "2026-12-09T14:29:56.000Z"
  },
  {
    "id": "apple-securitize-tokenized-stock",
    "symbol": "aapl",
    "name": "Apple (Securitize Tokenized Stock)",
    "current_price": 354.05,
    "market_cap": 56648,
    "market_cap_rank": 6360,
    "fully_diluted_valuation": 56648,
    "total_volume": 0,
    "high_24h": 354.05,
    "low_24h": 346.54,
    "price_change_24h": 7.51,
    "price_change_percentage_24h": 2.16861,
    "market_cap_change_24h": 1202.4,
    "market_cap_change_percentage_24h": 2.16861,
    "circulating_supply": 160,
    "total_supply": 160,
    "max_supply": null,
    "ath": 354.05,
    "ath_change_percentage": 0,
    "ath_date": "2026-12-09T00:10:10.000Z",
    "atl": 345.87,
    "atl_change_percentage": 2.36505,
    "atl_date": "2026-12-05T02:05:00.000Z",
    "roi": null,
    "last_updated": "2026-12-09T14:29:56.000Z"
  }
] as const;
