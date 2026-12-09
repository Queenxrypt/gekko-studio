/**
 * TEST FIXTURE ONLY. Never import from application code.
 * Trimmed copies of real CoinGecko Analyst responses recorded on 2026-12-09
 * (the tickers fixture is described at its declaration):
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


/**
 * GET /rwas/apple/tickers?depth=true&dex_pair_format=symbol&page=1, recorded
 * 2026-12-09. Kept: every ticker of the 4 catalogue tokens (36) plus 3 of
 * apple-bstocks-tokenized-stock (not in the catalogue). Exchange logos removed.
 */
export const RWA_APPLE_TICKERS_RESPONSE = {
  "name": "Apple",
  "tickers": [
    {
      "base": "AAPLX",
      "target": "USDT",
      "market": {
        "name": "BigONE",
        "identifier": "bigone",
        "has_trading_incentive": false
      },
      "last": 352.62,
      "volume": 4496.73,
      "cost_to_move_up_usd": 3959.949415914364,
      "cost_to_move_down_usd": 4044.0901625559236,
      "converted_last": {
        "btc": 0.00692486,
        "eth": 0.23325624,
        "usd": 352.53
      },
      "converted_volume": {
        "btc": 31.139233,
        "eth": 1049,
        "usd": 1585242
      },
      "bid_ask_spread_percentage": 0.517549,
      "timestamp": "2026-12-09T17:18:45+00:00",
      "last_traded_at": "2026-12-09T17:18:45+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://big.one/trade/AAPLX-USDT",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "USDT",
      "market": {
        "name": "BloFin",
        "identifier": "blofin_spot",
        "has_trading_incentive": false
      },
      "last": 353.26,
      "volume": 4082.769,
      "cost_to_move_up_usd": 136342.66445778738,
      "cost_to_move_down_usd": 177523.08719609532,
      "converted_last": {
        "btc": 0.00693743,
        "eth": 0.23367959,
        "usd": 353.17
      },
      "converted_volume": {
        "btc": 28.323925,
        "eth": 954.06,
        "usd": 1441919
      },
      "bid_ask_spread_percentage": 0.300173,
      "timestamp": "2026-12-09T17:18:44+00:00",
      "last_traded_at": "2026-12-09T17:18:44+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://blofin.com/spot/AAPLX-USDT",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "USD",
      "market": {
        "name": "Kraken",
        "identifier": "kraken",
        "has_trading_incentive": false
      },
      "last": 351.21457,
      "volume": 3797.738462,
      "cost_to_move_up_usd": 341714.05737281,
      "cost_to_move_down_usd": 324414.60549285996,
      "converted_last": {
        "btc": 0.0069086,
        "eth": 0.23244246,
        "usd": 351.3
      },
      "converted_volume": {
        "btc": 26.237061,
        "eth": 882.756,
        "usd": 1334154
      },
      "bid_ask_spread_percentage": 0.022784,
      "timestamp": "2026-12-09T17:16:48+00:00",
      "last_traded_at": "2026-12-09T17:16:48+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://pro.kraken.com/app/trade/aaplx-usd",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLON",
      "target": "USDT",
      "market": {
        "name": "KCEX",
        "identifier": "kcex",
        "has_trading_incentive": false
      },
      "last": 351.37,
      "volume": 1373.62,
      "cost_to_move_up_usd": 25514.84027952733,
      "cost_to_move_down_usd": 26401.427483636886,
      "converted_last": {
        "btc": 0.00690031,
        "eth": 0.23242937,
        "usd": 351.28
      },
      "converted_volume": {
        "btc": 9.478409,
        "eth": 319.27,
        "usd": 482529
      },
      "bid_ask_spread_percentage": 0.270024,
      "timestamp": "2026-12-09T17:18:49+00:00",
      "last_traded_at": "2026-12-09T17:18:49+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.kcex.com/exchange/AAPLON_USDT",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLON",
      "target": "USDT",
      "market": {
        "name": "Gate",
        "identifier": "gate",
        "has_trading_incentive": false
      },
      "last": 351.35,
      "volume": 631.853,
      "cost_to_move_up_usd": 156446.14719247838,
      "cost_to_move_down_usd": 210501.3162996649,
      "converted_last": {
        "btc": 0.00689992,
        "eth": 0.23241614,
        "usd": 351.26
      },
      "converted_volume": {
        "btc": 4.359736,
        "eth": 146.853,
        "usd": 221946
      },
      "bid_ask_spread_percentage": 0.26719,
      "timestamp": "2026-12-09T17:13:37+00:00",
      "last_traded_at": "2026-12-09T17:13:37+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://gate.io/trade/AAPLON_USDT",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLON",
      "target": "USDT",
      "market": {
        "name": "MEXC",
        "identifier": "mxc",
        "has_trading_incentive": false
      },
      "last": 352.59,
      "volume": 424.443,
      "cost_to_move_up_usd": 304425.90778785344,
      "cost_to_move_down_usd": 292425.8033086345,
      "converted_last": {
        "btc": 0.00692427,
        "eth": 0.23323639,
        "usd": 352.5
      },
      "converted_volume": {
        "btc": 2.938959,
        "eth": 98.996,
        "usd": 149617
      },
      "bid_ask_spread_percentage": 0.198582,
      "timestamp": "2026-12-09T17:18:47+00:00",
      "last_traded_at": "2026-12-09T17:18:47+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.mexc.com/exchange/AAPLON_USDT",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLON",
      "target": "USDT",
      "market": {
        "name": "CoinW",
        "identifier": "coinw",
        "has_trading_incentive": false
      },
      "last": 351.96,
      "volume": 348.485,
      "cost_to_move_up_usd": 1200.8087870412778,
      "cost_to_move_down_usd": 1240.4938663285711,
      "converted_last": {
        "btc": 0.0069119,
        "eth": 0.23281965,
        "usd": 351.87
      },
      "converted_volume": {
        "btc": 2.408694,
        "eth": 81.134,
        "usd": 122622
      },
      "bid_ask_spread_percentage": 0.669466,
      "timestamp": "2026-12-09T17:18:47+00:00",
      "last_traded_at": "2026-12-09T17:18:47+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.coinw.com/front/market",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLX",
      "target": "USDC",
      "market": {
        "name": "Raydium (CLMM)",
        "identifier": "raydium-clmm",
        "has_trading_incentive": false
      },
      "last": 351.4606426545097,
      "volume": 317.52124269756155,
      "cost_to_move_up_usd": 5252.037607680499,
      "cost_to_move_down_usd": 5236.25701409329,
      "converted_last": {
        "btc": 0.00690209,
        "eth": 0.23248933,
        "usd": 351.37
      },
      "converted_volume": {
        "btc": 2.191561,
        "eth": 73.82,
        "usd": 111568
      },
      "bid_ask_spread_percentage": 0.604564,
      "timestamp": "2026-12-09T17:16:08+00:00",
      "last_traded_at": "2026-12-09T17:16:08+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "usd-coin",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "USDT",
      "market": {
        "name": "Bybit",
        "identifier": "bybit_spot",
        "has_trading_incentive": false
      },
      "last": 352.6,
      "volume": 287.205,
      "cost_to_move_up_usd": 169717.81824793608,
      "cost_to_move_down_usd": 179719.09717744333,
      "converted_last": {
        "btc": 0.00692447,
        "eth": 0.23324301,
        "usd": 352.51
      },
      "converted_volume": {
        "btc": 1.988742,
        "eth": 66.989,
        "usd": 101243
      },
      "bid_ask_spread_percentage": 0.116187,
      "timestamp": "2026-12-09T17:17:24+00:00",
      "last_traded_at": "2026-12-09T17:17:24+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.bybit.com/trade/spot/AAPLX/USDT",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLON",
      "target": "USDT",
      "market": {
        "name": "WEEX",
        "identifier": "weex",
        "has_trading_incentive": false
      },
      "last": 352.37,
      "volume": 266.951223,
      "cost_to_move_up_usd": 417926.5362728049,
      "cost_to_move_down_usd": 224008.73585030288,
      "converted_last": {
        "btc": 0.00691995,
        "eth": 0.23309086,
        "usd": 352.28
      },
      "converted_volume": {
        "btc": 1.84729,
        "eth": 62.224,
        "usd": 94042
      },
      "bid_ask_spread_percentage": 0.379657,
      "timestamp": "2026-12-09T17:18:11+00:00",
      "last_traded_at": "2026-12-09T17:18:11+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.weex.com/trade/aaplon_usdt",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLX",
      "target": "USDC",
      "market": {
        "name": "Raydium (CLMM)",
        "identifier": "raydium-clmm",
        "has_trading_incentive": false
      },
      "last": 350.91123485579317,
      "volume": 265.9422730888431,
      "cost_to_move_up_usd": 5921.8034916350425,
      "cost_to_move_down_usd": 5904.010478487508,
      "converted_last": {
        "btc": 0.0068913,
        "eth": 0.2321259,
        "usd": 350.82
      },
      "converted_volume": {
        "btc": 1.832689,
        "eth": 61.732,
        "usd": 93299
      },
      "bid_ask_spread_percentage": 0.604869,
      "timestamp": "2026-12-09T17:18:13+00:00",
      "last_traded_at": "2026-12-09T17:18:13+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "usd-coin",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLON",
      "target": "USDT",
      "market": {
        "name": "Toobit",
        "identifier": "toobit",
        "has_trading_incentive": false
      },
      "last": 351.43,
      "volume": 212.311,
      "cost_to_move_up_usd": 160668.98812980056,
      "cost_to_move_down_usd": 191581.43642598813,
      "converted_last": {
        "btc": 0.00690149,
        "eth": 0.23246906,
        "usd": 351.34
      },
      "converted_volume": {
        "btc": 1.465263,
        "eth": 49.355738,
        "usd": 74594
      },
      "bid_ask_spread_percentage": 0.34088,
      "timestamp": "2026-12-09T17:18:10+00:00",
      "last_traded_at": "2026-12-09T17:18:10+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.toobit.com/en-US/spot/AAPLON_USDT",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLX",
      "target": "USDT",
      "market": {
        "name": "MEXC",
        "identifier": "mxc",
        "has_trading_incentive": false
      },
      "last": 352.56,
      "volume": 160.844,
      "cost_to_move_up_usd": 3287.017040706811,
      "cost_to_move_down_usd": 18908.854189429847,
      "converted_last": {
        "btc": 0.00692368,
        "eth": 0.23321655,
        "usd": 352.47
      },
      "converted_volume": {
        "btc": 1.113633,
        "eth": 37.511482,
        "usd": 56693
      },
      "bid_ask_spread_percentage": 0.198514,
      "timestamp": "2026-12-09T17:18:47+00:00",
      "last_traded_at": "2026-12-09T17:18:47+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.mexc.com/exchange/AAPLX_USDT",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLON",
      "target": "USDT",
      "market": {
        "name": "BingX",
        "identifier": "bingx",
        "has_trading_incentive": false
      },
      "last": 351.46,
      "volume": 156.29187290573398,
      "cost_to_move_up_usd": 57912.09077191652,
      "cost_to_move_down_usd": 63338.29060107207,
      "converted_last": {
        "btc": 0.00690208,
        "eth": 0.2324889,
        "usd": 351.37
      },
      "converted_volume": {
        "btc": 1.078739,
        "eth": 36.336126,
        "usd": 54917
      },
      "bid_ask_spread_percentage": 0.275701,
      "timestamp": "2026-12-09T17:18:47+00:00",
      "last_traded_at": "2026-12-09T17:18:47+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://bingx.com/en-us/spot/AAPLONUSDT",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLON",
      "target": "USDON",
      "market": {
        "name": "Ondo Stocks",
        "identifier": "ondo_global_markets",
        "has_trading_incentive": false
      },
      "last": 352.770031126,
      "volume": 107.350959448,
      "cost_to_move_up_usd": 17714730.35191289,
      "cost_to_move_down_usd": 9762318.694576122,
      "converted_last": {
        "btc": 0.00707775,
        "eth": 0.23290689,
        "usd": 352
      },
      "converted_volume": {
        "btc": 0.75980337,
        "eth": 25.002778,
        "usd": 37788
      },
      "bid_ask_spread_percentage": 0.017121,
      "timestamp": "2026-12-09T17:18:09+00:00",
      "last_traded_at": "2026-12-09T17:18:09+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://app.gm.ondo.finance/",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "ondo-u-s-dollar-token",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLX",
      "target": "USDT",
      "market": {
        "name": "Gate",
        "identifier": "gate",
        "has_trading_incentive": false
      },
      "last": 351.41,
      "volume": 76.405,
      "cost_to_move_up_usd": 132018.8114240212,
      "cost_to_move_down_usd": 165700.99279340712,
      "converted_last": {
        "btc": 0.0069011,
        "eth": 0.23245583,
        "usd": 351.32
      },
      "converted_volume": {
        "btc": 0.5272785,
        "eth": 17.760787,
        "usd": 26843
      },
      "bid_ask_spread_percentage": 0.076846,
      "timestamp": "2026-12-09T17:16:47+00:00",
      "last_traded_at": "2026-12-09T17:16:47+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://gate.io/trade/AAPLX_USDT",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "USDT",
      "market": {
        "name": "BingX",
        "identifier": "bingx",
        "has_trading_incentive": false
      },
      "last": 348.57,
      "volume": 75.16333,
      "cost_to_move_up_usd": 23197.772557626766,
      "cost_to_move_down_usd": 21580.206608683893,
      "converted_last": {
        "btc": 0.00732436,
        "eth": 0.23048614,
        "usd": 348.35
      },
      "converted_volume": {
        "btc": 0.5505235,
        "eth": 17.324105,
        "usd": 26183
      },
      "bid_ask_spread_percentage": 0.060236,
      "timestamp": "2026-12-08T05:52:19+00:00",
      "last_traded_at": "2026-12-08T05:52:19+00:00",
      "last_fetch_at": "2026-12-08T06:01:00+00:00",
      "is_anomaly": false,
      "is_stale": true,
      "trade_url": "https://bingx.com/en-us/spot/AAPLXUSDT",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "IDR",
      "market": {
        "name": "Bittime",
        "identifier": "bittime",
        "has_trading_incentive": false
      },
      "last": 6466179,
      "volume": 65.0342,
      "cost_to_move_up_usd": 7483.9200493108465,
      "cost_to_move_down_usd": 3986.4741004187745,
      "converted_last": {
        "btc": 0.00692659,
        "eth": 0.23304761,
        "usd": 352.22
      },
      "converted_volume": {
        "btc": 0.45046509,
        "eth": 15.156065,
        "usd": 22906
      },
      "bid_ask_spread_percentage": 0.30388,
      "timestamp": "2026-12-09T17:18:50+00:00",
      "last_traded_at": "2026-12-09T17:18:50+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.bittime.com/en/trade/aaplx-idr",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLON",
      "target": "USDT",
      "market": {
        "name": "LBank",
        "identifier": "lbank",
        "has_trading_incentive": false
      },
      "last": 351.15,
      "volume": 47.417,
      "cost_to_move_up_usd": 312981.2509696875,
      "cost_to_move_down_usd": 332358.42145902367,
      "converted_last": {
        "btc": 0.00689599,
        "eth": 0.23228384,
        "usd": 351.06
      },
      "converted_volume": {
        "btc": 0.32698732,
        "eth": 11.014203,
        "usd": 16646.33
      },
      "bid_ask_spread_percentage": 0.201059,
      "timestamp": "2026-12-09T17:18:49+00:00",
      "last_traded_at": "2026-12-09T17:18:49+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.lbank.com/trade/aaplon_usdt",
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPL",
      "target": "USDC",
      "market": {
        "name": "Raydium (CLMM)",
        "identifier": "raydium-clmm",
        "has_trading_incentive": false
      },
      "last": 351.0055660624,
      "volume": 39.859929,
      "cost_to_move_up_usd": 6103.856139312125,
      "cost_to_move_down_usd": 6085.516119638921,
      "converted_last": {
        "btc": 0.00689316,
        "eth": 0.2321883,
        "usd": 350.92
      },
      "converted_volume": {
        "btc": 0.27476075,
        "eth": 9.255009,
        "usd": 13987.57
      },
      "bid_ask_spread_percentage": 0.605323,
      "timestamp": "2026-12-09T17:16:48+00:00",
      "last_traded_at": "2026-12-09T17:16:48+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-backpack-securities",
      "target_coin_id": "usd-coin",
      "coin_mcap_usd": 121808.85429569897
    },
    {
      "base": "AAPLX",
      "target": "USDT",
      "market": {
        "name": "LBank",
        "identifier": "lbank",
        "has_trading_incentive": false
      },
      "last": 352.71,
      "volume": 34.494,
      "cost_to_move_up_usd": 372680.8986876182,
      "cost_to_move_down_usd": 133332.78984672233,
      "converted_last": {
        "btc": 0.00692663,
        "eth": 0.23331577,
        "usd": 352.62
      },
      "converted_volume": {
        "btc": 0.23892715,
        "eth": 8.047994,
        "usd": 12163.34
      },
      "bid_ask_spread_percentage": 0.260601,
      "timestamp": "2026-12-09T17:18:49+00:00",
      "last_traded_at": "2026-12-09T17:18:49+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.lbank.com/trade/aaplx_usdt",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "USDC",
      "market": {
        "name": "Hadron",
        "identifier": "hadron",
        "has_trading_incentive": false
      },
      "last": 352.8890070787,
      "volume": 27.99433512,
      "cost_to_move_up_usd": 348.9394467401253,
      "cost_to_move_down_usd": 347.89100192558345,
      "converted_last": {
        "btc": 0.00693014,
        "eth": 0.23343418,
        "usd": 352.8
      },
      "converted_volume": {
        "btc": 0.19400479,
        "eth": 6.534835,
        "usd": 9876.43
      },
      "bid_ask_spread_percentage": 0.632642,
      "timestamp": "2026-12-09T17:11:37+00:00",
      "last_traded_at": "2026-12-09T17:11:37+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "usd-coin",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "USDT",
      "market": {
        "name": "XT.COM",
        "identifier": "xt",
        "has_trading_incentive": false
      },
      "last": 351.41,
      "volume": 12.43,
      "cost_to_move_up_usd": 5458.484683120998,
      "cost_to_move_down_usd": 6055.588019537432,
      "converted_last": {
        "btc": 0.0069011,
        "eth": 0.23245583,
        "usd": 351.32
      },
      "converted_volume": {
        "btc": 0.08578066,
        "eth": 2.889426,
        "usd": 4366.94
      },
      "bid_ask_spread_percentage": 0.076846,
      "timestamp": "2026-12-09T17:16:04+00:00",
      "last_traded_at": "2026-12-09T17:16:04+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.xt.com/trade/aaplx_usdt",
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "USDC",
      "market": {
        "name": "Byreal",
        "identifier": "byreal",
        "has_trading_incentive": false
      },
      "last": 351.23293876747175,
      "volume": 3.6132018557123233,
      "cost_to_move_up_usd": 689.6589154815421,
      "cost_to_move_down_usd": 687.5867241013635,
      "converted_last": {
        "btc": 0.00689762,
        "eth": 0.2323387,
        "usd": 351.15
      },
      "converted_volume": {
        "btc": 0.0249225,
        "eth": 0.83948663,
        "usd": 1268.76
      },
      "bid_ask_spread_percentage": 0.643395,
      "timestamp": "2026-12-09T17:11:35+00:00",
      "last_traded_at": "2026-12-09T17:11:35+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "usd-coin",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "WSOL",
      "market": {
        "name": "Meteora",
        "identifier": "meteora",
        "has_trading_incentive": false
      },
      "last": 5.6581983376813385,
      "volume": 2.426019246296316,
      "cost_to_move_up_usd": 36.805178374994306,
      "cost_to_move_down_usd": 36.69459128380685,
      "converted_last": {
        "btc": 0.00708797,
        "eth": 0.23324301,
        "usd": 352.51
      },
      "converted_volume": {
        "btc": 0.01719554,
        "eth": 0.56585202,
        "usd": 855.2
      },
      "bid_ask_spread_percentage": 1.82604,
      "timestamp": "2026-12-09T16:27:56+00:00",
      "last_traded_at": "2026-12-09T16:27:56+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "wrapped-solana",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLON",
      "target": "WETH",
      "market": {
        "name": "Uniswap V3 (BSC)",
        "identifier": "uniswap-bsc",
        "has_trading_incentive": false
      },
      "last": 0.2404743538,
      "volume": 1.9054555542,
      "cost_to_move_up_usd": 54.079004303082996,
      "cost_to_move_down_usd": 53.91651521746414,
      "converted_last": {
        "btc": 0.00733426,
        "eth": 0.22902336,
        "usd": 346.13
      },
      "converted_volume": {
        "btc": 0.0139751,
        "eth": 0.43639384,
        "usd": 659.54
      },
      "bid_ask_spread_percentage": 12.75457,
      "timestamp": "2026-12-06T20:23:39+00:00",
      "last_traded_at": "2026-12-06T20:23:39+00:00",
      "last_fetch_at": "2026-12-07T04:23:30+00:00",
      "is_anomaly": true,
      "is_stale": true,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "binance-peg-weth",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLON",
      "target": "SPCXON",
      "market": {
        "name": "CommunityV3",
        "identifier": "communityv3",
        "has_trading_incentive": false
      },
      "last": 2.5870668347,
      "volume": 1.4128491686,
      "cost_to_move_up_usd": 107.30341621384774,
      "cost_to_move_down_usd": 106.98100580320758,
      "converted_last": {
        "btc": 0.00711405,
        "eth": 0.2341015,
        "usd": 353.81
      },
      "converted_volume": {
        "btc": 0.01005108,
        "eth": 0.33075011,
        "usd": 499.88
      },
      "bid_ask_spread_percentage": 0.700292,
      "timestamp": "2026-12-09T15:51:57+00:00",
      "last_traded_at": "2026-12-09T15:51:57+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "spacex-ondo-tokenized-stock",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLON",
      "target": "USDC",
      "market": {
        "name": "Uniswap V3 (Ethereum)",
        "identifier": "uniswap_v3",
        "has_trading_incentive": false
      },
      "last": 348.7311489113,
      "volume": 1.1889104029,
      "cost_to_move_up_usd": 226.35531860536625,
      "cost_to_move_down_usd": 225.67519756358416,
      "converted_last": {
        "btc": 0.00684849,
        "eth": 0.23068378,
        "usd": 348.64
      },
      "converted_volume": {
        "btc": 0.00814224,
        "eth": 0.27426235,
        "usd": 414.51
      },
      "bid_ask_spread_percentage": 0.645889,
      "timestamp": "2026-12-09T15:23:17+00:00",
      "last_traded_at": "2026-12-09T15:23:17+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": true,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "usd-coin",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLX",
      "target": "WSOL",
      "market": {
        "name": "Pancakeswap V3 (Solana)",
        "identifier": "pancakeswap-v3-solana",
        "has_trading_incentive": false
      },
      "last": 5.673509338029204,
      "volume": 0.8144044135117178,
      "cost_to_move_up_usd": 22.94772981902349,
      "cost_to_move_down_usd": 22.878779665754692,
      "converted_last": {
        "btc": 0.00708797,
        "eth": 0.23324301,
        "usd": 352.51
      },
      "converted_volume": {
        "btc": 0.00577247,
        "eth": 0.18995413,
        "usd": 287.09
      },
      "bid_ask_spread_percentage": 1.648617,
      "timestamp": "2026-12-09T17:16:05+00:00",
      "last_traded_at": "2026-12-09T17:16:05+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "wrapped-solana",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLX",
      "target": "WSOL",
      "market": {
        "name": "Raydium (CLMM)",
        "identifier": "raydium-clmm",
        "has_trading_incentive": false
      },
      "last": 5.669414102206462,
      "volume": 0.6027905190685443,
      "cost_to_move_up_usd": 36.32859987569643,
      "cost_to_move_down_usd": 36.21944474143154,
      "converted_last": {
        "btc": 0.00708797,
        "eth": 0.23324301,
        "usd": 352.51
      },
      "converted_volume": {
        "btc": 0.00427256,
        "eth": 0.14059667,
        "usd": 212.49
      },
      "bid_ask_spread_percentage": 1.903914,
      "timestamp": "2026-12-09T16:51:18+00:00",
      "last_traded_at": "2026-12-09T16:51:18+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "wrapped-solana",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLON",
      "target": "ASX",
      "market": {
        "name": "PancakeSwap (v2)",
        "identifier": "pancakeswap_new",
        "has_trading_incentive": false
      },
      "last": 7144.900791031,
      "volume": 0.1443601687,
      "cost_to_move_up_usd": 136.3577459171887,
      "cost_to_move_down_usd": 135.94803708958239,
      "converted_last": {
        "btc": 0.00704827,
        "eth": 0.23730907,
        "usd": 358.66
      },
      "converted_volume": {
        "btc": 0.00101749,
        "eth": 0.03425798,
        "usd": 51.78
      },
      "bid_ask_spread_percentage": 0.661726,
      "timestamp": "2026-12-09T17:09:41+00:00",
      "last_traded_at": "2026-12-09T17:09:41+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": true,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "asx-capital",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPL",
      "target": "AAPLX",
      "market": {
        "name": "Raydium (CLMM)",
        "identifier": "raydium-clmm",
        "has_trading_incentive": false
      },
      "last": 1.0030438118547078,
      "volume": 0.105554,
      "cost_to_move_up_usd": 35.7111652131928,
      "cost_to_move_down_usd": 35.60386526089791,
      "converted_last": {
        "btc": 0.00776598,
        "eth": 0.2300547,
        "usd": 347.69
      },
      "converted_volume": {
        "btc": 0.00081973,
        "eth": 0.02428319,
        "usd": 36.7
      },
      "bid_ask_spread_percentage": 0.781964,
      "timestamp": "2026-12-06T02:34:10+00:00",
      "last_traded_at": "2026-12-06T02:34:10+00:00",
      "last_fetch_at": "2026-12-06T10:34:00+00:00",
      "is_anomaly": false,
      "is_stale": true,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-backpack-securities",
      "target_coin_id": "apple-xstock",
      "coin_mcap_usd": 121808.85429569897
    },
    {
      "base": "AAPLON",
      "target": "AAPL",
      "market": {
        "name": "Uniswap V4 (Robinhood)",
        "identifier": "uniswap-v4-robinhood",
        "has_trading_incentive": false
      },
      "last": 1.0039545463125459,
      "volume": 0.07579499429,
      "cost_to_move_up_usd": 995.0304188204163,
      "cost_to_move_down_usd": 992.0406895345194,
      "converted_last": {
        "btc": 0.00647406,
        "eth": 0.22973777,
        "usd": 347.21
      },
      "converted_volume": {
        "btc": 0.0004907,
        "eth": 0.01741297,
        "usd": 26.32
      },
      "bid_ask_spread_percentage": 0.610803,
      "timestamp": "2026-12-03T08:37:58+00:00",
      "last_traded_at": "2026-12-03T08:37:58+00:00",
      "last_fetch_at": "2026-12-03T16:37:50+00:00",
      "is_anomaly": false,
      "is_stale": true,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "apple-robinhood-tokenized-stock",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLON",
      "target": "BSC-USD",
      "market": {
        "name": "Pancakeswap Infinity CLMM (BSC)",
        "identifier": "pancakeswap-infinity-clmm",
        "has_trading_incentive": false
      },
      "last": 316.9064693388,
      "volume": 0.01406453274,
      "cost_to_move_up_usd": 71.15327146095825,
      "cost_to_move_down_usd": 70.9394799874007,
      "converted_last": {
        "btc": 0.0066349,
        "eth": 0.20955984,
        "usd": 316.72
      },
      "converted_volume": {
        "btc": 0.00009332,
        "eth": 0.00294736,
        "usd": 4.45
      },
      "bid_ask_spread_percentage": 0.715522,
      "timestamp": "2026-12-08T01:04:45+00:00",
      "last_traded_at": "2026-12-08T01:04:45+00:00",
      "last_fetch_at": "2026-12-08T09:04:40+00:00",
      "is_anomaly": true,
      "is_stale": true,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "binance-bridged-usdt-bnb-smart-chain",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLX",
      "target": "SPYX",
      "market": {
        "name": "Meteora",
        "identifier": "meteora",
        "has_trading_incentive": false
      },
      "last": 0.4847195801492638,
      "volume": 0.00922096523273247,
      "cost_to_move_up_usd": 77.65774100389949,
      "cost_to_move_down_usd": 77.4244058031212,
      "converted_last": {
        "btc": 0.00704681,
        "eth": 0.23188863,
        "usd": 350.47
      },
      "converted_volume": {
        "btc": 0.00006498,
        "eth": 0.00213824,
        "usd": 3.23
      },
      "bid_ask_spread_percentage": 4.883167,
      "timestamp": "2026-12-09T15:30:39+00:00",
      "last_traded_at": "2026-12-09T15:30:39+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": true,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-xstock",
      "target_coin_id": "sp500-xstock",
      "coin_mcap_usd": 12795324.441543238
    },
    {
      "base": "AAPLON",
      "target": "USDC",
      "market": {
        "name": "Uniswap V3 (Ethereum)",
        "identifier": "uniswap_v3",
        "has_trading_incentive": false
      },
      "last": 351.4243978348,
      "volume": 0.003221247605,
      "cost_to_move_up_usd": 47.10729731819958,
      "cost_to_move_down_usd": 46.96575585001146,
      "converted_last": {
        "btc": 0.00646637,
        "eth": 0.23232953,
        "usd": 351.13
      },
      "converted_volume": {
        "btc": 0.00002083,
        "eth": 0.00074839,
        "usd": 1.13
      },
      "bid_ask_spread_percentage": 1.881887,
      "timestamp": "2026-12-03T08:31:39+00:00",
      "last_traded_at": "2026-12-03T08:31:39+00:00",
      "last_fetch_at": "2026-12-03T16:31:30+00:00",
      "is_anomaly": false,
      "is_stale": true,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-ondo-tokenized-stock",
      "target_coin_id": "usd-coin",
      "coin_mcap_usd": 7319404.813122533
    },
    {
      "base": "AAPLB",
      "target": "USDT",
      "market": {
        "name": "Binance",
        "identifier": "binance",
        "has_trading_incentive": false
      },
      "last": 351.28,
      "volume": 1512.195,
      "cost_to_move_up_usd": 241216.95000422734,
      "cost_to_move_down_usd": 267606.1133621512,
      "converted_last": {
        "btc": 0.00689855,
        "eth": 0.23236983,
        "usd": 351.19
      },
      "converted_volume": {
        "btc": 10.431947,
        "eth": 351.388,
        "usd": 531071
      },
      "bid_ask_spread_percentage": 0.018536,
      "timestamp": "2026-12-09T17:15:27+00:00",
      "last_traded_at": "2026-12-09T17:15:27+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://www.binance.com/en/trade/AAPLB_USDT",
      "token_info_url": null,
      "coin_id": "apple-bstocks-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7346998.857437655
    },
    {
      "base": "AAPLB",
      "target": "USDT",
      "market": {
        "name": "Poloniex",
        "identifier": "poloniex",
        "has_trading_incentive": false
      },
      "last": 350.91,
      "volume": 881.478575,
      "cost_to_move_up_usd": 1760.4932526927178,
      "cost_to_move_down_usd": 1919.5063609803963,
      "converted_last": {
        "btc": 0.00689128,
        "eth": 0.23212508,
        "usd": 350.82
      },
      "converted_volume": {
        "btc": 6.074516,
        "eth": 204.613,
        "usd": 309243
      },
      "bid_ask_spread_percentage": 0.352223,
      "timestamp": "2026-12-09T17:18:46+00:00",
      "last_traded_at": "2026-12-09T17:18:46+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": "https://poloniex.com/trade/AAPL_USDT/?type=spot",
      "token_info_url": null,
      "coin_id": "apple-bstocks-tokenized-stock",
      "target_coin_id": "tether",
      "coin_mcap_usd": 7346998.857437655
    },
    {
      "base": "AAPLB",
      "target": "BSC-USD",
      "market": {
        "name": "Metric (BSC)",
        "identifier": "metric-bsc",
        "has_trading_incentive": false
      },
      "last": 351.7048831038,
      "volume": 673.4511448571,
      "cost_to_move_up_usd": 5303.739276774222,
      "cost_to_move_down_usd": 5287.803337188243,
      "converted_last": {
        "btc": 0.00691529,
        "eth": 0.2326095,
        "usd": 351.55
      },
      "converted_volume": {
        "btc": 4.65711,
        "eth": 156.651,
        "usd": 236755
      },
      "bid_ask_spread_percentage": 0.607513,
      "timestamp": "2026-12-09T17:13:35+00:00",
      "last_traded_at": "2026-12-09T17:13:35+00:00",
      "last_fetch_at": "2026-12-09T17:18:50+00:00",
      "is_anomaly": false,
      "is_stale": false,
      "trade_url": null,
      "token_info_url": null,
      "coin_id": "apple-bstocks-tokenized-stock",
      "target_coin_id": "binance-bridged-usdt-bnb-smart-chain",
      "coin_mcap_usd": 7346998.857437655
    }
  ]
} as const;
