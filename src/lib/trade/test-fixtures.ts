/**
 * TEST FIXTURES ONLY. Never import from application code.
 *
 * Real responses captured on December 10, 2026 (read-only requests):
 * - Solana mainnet getMultipleAccounts([mint, Clock], jsonParsed) at slot 479615623.
 * - Jupiter GET /swap/v2/order quotes without a taker (no transaction).
 * Kept verbatim so parsers are tested against real shapes.
 */

export const RPC_AAPLX_WITH_CLOCK = {
  "context": {
    "apiVersion": "4.5.0-rc.1",
    "slot": 479615623
  },
  "value": [
    {
      "data": {
        "parsed": {
          "info": {
            "decimals": 8,
            "extensions": [
              {
                "extension": "metadataPointer",
                "state": {
                  "authority": "5aMNNLQJwAEeoemTEMkv5NVjqKwvvefRYCQ5Z67HFvEq",
                  "metadataAddress": "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp"
                }
              },
              {
                "extension": "permanentDelegate",
                "state": {
                  "delegate": "5aMNNLQJwAEeoemTEMkv5NVjqKwvvefRYCQ5Z67HFvEq"
                }
              },
              {
                "extension": "defaultAccountState",
                "state": {
                  "accountState": "initialized"
                }
              },
              {
                "extension": "scaledUiAmountConfig",
                "state": {
                  "authority": "S7vYFFWH6BjJyEsdrPQpqpYTqLTrPRK6KW3VwsJuRaS",
                  "multiplier": "1.0032690125398187",
                  "newMultiplier": "1.0038023030588032",
                  "newMultiplierEffectiveTimestamp": 1794447000
                }
              },
              {
                "extension": "pausableConfig",
                "state": {
                  "authority": "JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs",
                  "paused": false
                }
              },
              {
                "extension": "confidentialTransferMint",
                "state": {
                  "auditorElgamalPubkey": null,
                  "authority": "5aMNNLQJwAEeoemTEMkv5NVjqKwvvefRYCQ5Z67HFvEq",
                  "autoApproveNewAccounts": false
                }
              },
              {
                "extension": "transferHook",
                "state": {
                  "authority": "5aMNNLQJwAEeoemTEMkv5NVjqKwvvefRYCQ5Z67HFvEq",
                  "programId": null
                }
              },
              {
                "extension": "tokenMetadata",
                "state": {
                  "additionalMetadata": [],
                  "mint": "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
                  "name": "Apple xStock",
                  "symbol": "AAPLx",
                  "updateAuthority": "5aMNNLQJwAEeoemTEMkv5NVjqKwvvefRYCQ5Z67HFvEq",
                  "uri": "https://xstocks-metadata.backed.fi/tokens/Solana/AAPLx/metadata.json"
                }
              }
            ],
            "freezeAuthority": "JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs",
            "isInitialized": true,
            "mintAuthority": "7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj",
            "supply": "15376014256897"
          },
          "type": "mint"
        },
        "program": "spl-token-2022",
        "space": 678
      },
      "executable": false,
      "lamports": 688958655,
      "owner": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
      "rentEpoch": 18446744073709552000,
      "space": 678
    },
    {
      "data": {
        "parsed": {
          "info": {
            "epoch": 1110,
            "epochStartTimestamp": 1796845733,
            "leaderScheduleEpoch": 1111,
            "slot": 479615623,
            "unixTimestamp": 1796866280
          },
          "type": "clock"
        },
        "program": "sysvar",
        "space": 40
      },
      "executable": false,
      "lamports": 1169280,
      "owner": "Sysvar1111111111111111111111111111111111111",
      "rentEpoch": 18446744073709552000,
      "space": 40
    }
  ]
} as const;

export const RPC_AAPLON_WITH_CLOCK = {
  "context": {
    "apiVersion": "4.5.0-rc.1",
    "slot": 479615623
  },
  "value": [
    {
      "data": {
        "parsed": {
          "info": {
            "decimals": 9,
            "extensions": [
              {
                "extension": "scaledUiAmountConfig",
                "state": {
                  "authority": "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
                  "multiplier": "1.0039083015136119",
                  "newMultiplier": "1.0039083015136119",
                  "newMultiplierEffectiveTimestamp": 1794445444
                }
              },
              {
                "extension": "metadataPointer",
                "state": {
                  "authority": "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
                  "metadataAddress": "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo"
                }
              },
              {
                "extension": "pausableConfig",
                "state": {
                  "authority": "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
                  "paused": false
                }
              },
              {
                "extension": "defaultAccountState",
                "state": {
                  "accountState": "initialized"
                }
              },
              {
                "extension": "confidentialTransferMint",
                "state": {
                  "auditorElgamalPubkey": null,
                  "authority": "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
                  "autoApproveNewAccounts": false
                }
              },
              {
                "extension": "transferHook",
                "state": {
                  "authority": "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
                  "programId": null
                }
              },
              {
                "extension": "tokenMetadata",
                "state": {
                  "additionalMetadata": [],
                  "mint": "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo",
                  "name": "Apple (Ondo Tokenized)",
                  "symbol": "AAPLon",
                  "updateAuthority": "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
                  "uri": "https://app.ondo.finance/api/v2/assets/AAPLon/sol_metadata.json"
                }
              }
            ],
            "freezeAuthority": "51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK",
            "isInitialized": true,
            "mintAuthority": "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
            "supply": "1475339287303"
          },
          "type": "mint"
        },
        "program": "spl-token-2022",
        "space": 648
      },
      "executable": false,
      "lamports": 5400960,
      "owner": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
      "rentEpoch": 18446744073709552000,
      "space": 648
    },
    {
      "data": {
        "parsed": {
          "info": {
            "epoch": 1110,
            "epochStartTimestamp": 1796845733,
            "leaderScheduleEpoch": 1111,
            "slot": 479615623,
            "unixTimestamp": 1796866280
          },
          "type": "clock"
        },
        "program": "sysvar",
        "space": 40
      },
      "executable": false,
      "lamports": 1169280,
      "owner": "Sysvar1111111111111111111111111111111111111",
      "rentEpoch": 18446744073709552000,
      "space": 40
    }
  ]
} as const;

export const RPC_SECURITIZE_WITH_CLOCK = {
  "context": {
    "apiVersion": "4.5.0-rc.1",
    "slot": 479615623
  },
  "value": [
    {
      "data": {
        "parsed": {
          "info": {
            "decimals": 6,
            "extensions": [
              {
                "extension": "metadataPointer",
                "state": {
                  "authority": "Ui3bQKRdTzNRv21sPuXTgmzuz4dLh3sH3B9Y5sxapSR",
                  "metadataAddress": "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD"
                }
              },
              {
                "extension": "pausableConfig",
                "state": {
                  "authority": "Ui3bQKRdTzNRv21sPuXTgmzuz4dLh3sH3B9Y5sxapSR",
                  "paused": false
                }
              },
              {
                "extension": "defaultAccountState",
                "state": {
                  "accountState": "frozen"
                }
              },
              {
                "extension": "permanentDelegate",
                "state": {
                  "delegate": "Ui3bQKRdTzNRv21sPuXTgmzuz4dLh3sH3B9Y5sxapSR"
                }
              },
              {
                "extension": "scaledUiAmountConfig",
                "state": {
                  "authority": "Ui3bQKRdTzNRv21sPuXTgmzuz4dLh3sH3B9Y5sxapSR",
                  "multiplier": "1",
                  "newMultiplier": "1",
                  "newMultiplierEffectiveTimestamp": 0
                }
              },
              {
                "extension": "tokenMetadata",
                "state": {
                  "additionalMetadata": [],
                  "mint": "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD",
                  "name": "Apple - Securitize",
                  "symbol": "AAPL",
                  "updateAuthority": "Ui3bQKRdTzNRv21sPuXTgmzuz4dLh3sH3B9Y5sxapSR",
                  "uri": "https://metadata.securitize.io/aapl.json"
                }
              }
            ],
            "freezeAuthority": "AQYBEemPzcKpSYne3ZuB6pSjYMFDjwuvDhnskZSS8Upp",
            "isInitialized": true,
            "mintAuthority": "AQYBEemPzcKpSYne3ZuB6pSjYMFDjwuvDhnskZSS8Upp",
            "supply": "160000000"
          },
          "type": "mint"
        },
        "program": "spl-token-2022",
        "space": 518
      },
      "executable": false,
      "lamports": 4196080,
      "owner": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
      "rentEpoch": 18446744073709552000,
      "space": 518
    },
    {
      "data": {
        "parsed": {
          "info": {
            "epoch": 1110,
            "epochStartTimestamp": 1796845733,
            "leaderScheduleEpoch": 1111,
            "slot": 479615623,
            "unixTimestamp": 1796866280
          },
          "type": "clock"
        },
        "program": "sysvar",
        "space": 40
      },
      "executable": false,
      "lamports": 1169280,
      "owner": "Sysvar1111111111111111111111111111111111111",
      "rentEpoch": 18446744073709552000,
      "space": 40
    }
  ]
} as const;

export const JUP_QUOTE_SOL_AAPLX = {
  "swapType": "aggregator",
  "inAmount": "100000000",
  "outAmount": "1739536",
  "otherAmountThreshold": "1739536",
  "swapMode": "ExactIn",
  "slippageBps": 0,
  "priceImpactPct": "-0.0014564135278340778",
  "routePlan": [
    {
      "percent": 100,
      "bps": 10000,
      "usdValue": 6.0870396279041605,
      "swapInfo": {
        "ammKey": "BH9my7Cf1XtPxXvbq1MGFE8Ru7kzs34y3LNDPcTF3Z9Z",
        "label": "Obsidian",
        "inputMint": "So11111111111111111111111111111111111111112",
        "outputMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        "inAmount": "100000000",
        "outAmount": "6087557"
      }
    },
    {
      "percent": 100,
      "bps": 10000,
      "usdValue": 6.0870396279041605,
      "swapInfo": {
        "ammKey": "Djdm88bGU5NLHvMEWCZqsbLGd28vL8KeS2mxejTnPzoW",
        "label": "Whirlpool",
        "inputMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        "outputMint": "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
        "inAmount": "6087557",
        "outAmount": "1741277"
      }
    }
  ],
  "feeMint": "So11111111111111111111111111111111111111112",
  "feeBps": 10,
  "platformFee": {
    "feeBps": 10,
    "feeMint": "So11111111111111111111111111111111111111112"
  },
  "signatureFeeLamports": 0,
  "signatureFeePayer": null,
  "prioritizationFeeLamports": 0,
  "prioritizationFeePayer": null,
  "rentFeeLamports": 0,
  "rentFeePayer": null,
  "transaction": null,
  "gasless": false,
  "jitOptimized": false,
  "taker": null,
  "inputMint": "So11111111111111111111111111111111111111112",
  "outputMint": "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
  "router": "metis",
  "guaranteedPrice": false,
  "requestId": "01a25ea1-0328-75cc-a182-59b3b68846c5",
  "inUsdValue": 6.0870396279041605,
  "outUsdValue": 6.078174381045619,
  "swapUsdValue": 6.0870396279041605,
  "priceImpact": -0.14564135278340778,
  "mode": "ultra",
  "totalTime": 12
} as const;

export const JUP_QUOTE_USDC_AAPLX_RFQ = {
  "inputMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "outputMint": "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
  "inAmount": "10000000",
  "outAmount": "2858030",
  "otherAmountThreshold": "2858030",
  "swapMode": "ExactIn",
  "slippageBps": 0,
  "priceImpactPct": "-0.001190439407846393",
  "routePlan": [
    {
      "percent": 100,
      "bps": 10000,
      "usdValue": 9.998246208497342,
      "swapInfo": {
        "ammKey": "9BB7Tt5uE5VdRsxA5XRqrjwNaq8XtgAUQW8czA6ymUPG",
        "label": "JupiterZ",
        "inputMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        "outputMint": "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
        "inAmount": "10000000",
        "outAmount": "2858030"
      }
    }
  ],
  "feeMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "feeBps": 10,
  "transaction": null,
  "gasless": true,
  "jitOptimized": false,
  "signatureFeeLamports": 0,
  "signatureFeePayer": null,
  "prioritizationFeeLamports": 0,
  "prioritizationFeePayer": null,
  "rentFeeLamports": 0,
  "rentFeePayer": null,
  "requestId": "01a25ea1-0e98-721c-ae35-1a2d2b742518",
  "swapType": "rfq",
  "router": "jupiterz",
  "guaranteedPrice": true,
  "quoteId": "41c8ff8c-63bb-512e-b335-d27c4cb11241",
  "maker": "9BB7Tt5uE5VdRsxA5XRqrjwNaq8XtgAUQW8czA6ymUPG",
  "taker": null,
  "platformFee": {
    "feeBps": 10,
    "feeMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
  },
  "inUsdValue": 9.998246208497342,
  "outUsdValue": 9.986343902201396,
  "swapUsdValue": 9.998246208497342,
  "priceImpact": -0.11904394078463928,
  "mode": "ultra",
  "totalTime": 44
} as const;

export const JUP_QUOTE_USDC_SECURITIZE = {
  "swapType": "aggregator",
  "inAmount": "10000000",
  "outAmount": "28713",
  "otherAmountThreshold": "28713",
  "swapMode": "ExactIn",
  "slippageBps": 0,
  "priceImpactPct": "-1",
  "routePlan": [
    {
      "percent": 100,
      "bps": 10000,
      "usdValue": 9.998246208497342,
      "swapInfo": {
        "ammKey": "HMEpJVXNmaxSNebepQGPAXokeiKuRfWHBYjye25Ffk7H",
        "label": "BisonFi",
        "inputMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        "outputMint": "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD",
        "inAmount": "10000000",
        "outAmount": "28741"
      }
    }
  ],
  "feeMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "feeBps": 10,
  "platformFee": {
    "feeBps": 10,
    "feeMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
  },
  "signatureFeeLamports": 0,
  "signatureFeePayer": null,
  "prioritizationFeeLamports": 0,
  "prioritizationFeePayer": null,
  "rentFeeLamports": 0,
  "rentFeePayer": null,
  "transaction": null,
  "gasless": false,
  "jitOptimized": false,
  "taker": null,
  "inputMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "outputMint": "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD",
  "router": "metis",
  "guaranteedPrice": false,
  "requestId": "01a25ea1-5302-760f-8cf8-65ce0c9354b5",
  "inUsdValue": 9.998246208497342,
  "outUsdValue": 0,
  "swapUsdValue": 9.998246208497342,
  "priceImpact": -100,
  "mode": "ultra",
  "totalTime": 40
} as const;

export const JUP_ERROR_SOL_AAPLON = {
  "error": "Only USDC is available for swapping with Ondo tokens"
} as const;

/**
 * Captured 2026-12-13 (getMultipleAccounts, jsonParsed): Paxos PAXG
 * (Token-2022 with transferFeeConfig and other extensions), Tether XAUt0
 * (original SPL Token program, no extensions), then the Clock. Public onchain
 * data, read-only.
 */
export const RPC_GOLD_WITH_CLOCK = {
  "context": {
    "apiVersion": "4.5.0-rc.1",
    "slot": 481064488
  },
  "value": [
    {
      "data": {
        "parsed": {
          "info": {
            "decimals": 6,
            "extensions": [
              {
                "extension": "mintCloseAuthority",
                "state": {
                  "closeAuthority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk"
                }
              },
              {
                "extension": "permanentDelegate",
                "state": {
                  "delegate": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk"
                }
              },
              {
                "extension": "transferFeeConfig",
                "state": {
                  "newerTransferFee": {
                    "epoch": 974,
                    "maximumFee": 0,
                    "transferFeeBasisPoints": 0
                  },
                  "olderTransferFee": {
                    "epoch": 974,
                    "maximumFee": 0,
                    "transferFeeBasisPoints": 0
                  },
                  "transferFeeConfigAuthority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
                  "withdrawWithheldAuthority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
                  "withheldAmount": 0
                }
              },
              {
                "extension": "confidentialTransferMint",
                "state": {
                  "auditorElgamalPubkey": null,
                  "authority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
                  "autoApproveNewAccounts": false
                }
              },
              {
                "extension": "confidentialTransferFeeConfig",
                "state": {
                  "authority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
                  "harvestToMintEnabled": true,
                  "withdrawWithheldAuthorityElgamalPubkey": "JtHMep09Cn/hbtk35WhESnMWz/fHSkVULuCwpLLu7m0=",
                  "withheldAmount": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="
                }
              },
              {
                "extension": "transferHook",
                "state": {
                  "authority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
                  "programId": null
                }
              },
              {
                "extension": "metadataPointer",
                "state": {
                  "authority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
                  "metadataAddress": "5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW"
                }
              },
              {
                "extension": "tokenMetadata",
                "state": {
                  "additionalMetadata": [],
                  "mint": "5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW",
                  "name": "PAX Gold",
                  "symbol": "PAXG",
                  "updateAuthority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
                  "uri": "https://token-metadata.paxos.com/paxg_metadata/prod/solana/paxg_metadata.json"
                }
              }
            ],
            "freezeAuthority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
            "isInitialized": true,
            "mintAuthority": "vrmi2ELTKnUYZnNMiv6nkZv5SKptA2uu9nFSYrehgj1",
            "supply": "4909716637"
          },
          "type": "mint"
        },
        "program": "spl-token-2022",
        "space": 861
      },
      "executable": false,
      "lamports": 6883440,
      "owner": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
      "rentEpoch": 18446744073709552000,
      "space": 861
    },
    {
      "data": {
        "parsed": {
          "info": {
            "decimals": 6,
            "freezeAuthority": "9FJsE8HkoJgxbbydk2R1Gc3hUruNJWwXR6AKYZWWY7Sy",
            "isInitialized": true,
            "mintAuthority": "9FJsE8HkoJgxbbydk2R1Gc3hUruNJWwXR6AKYZWWY7Sy",
            "supply": "2327314189"
          },
          "type": "mint"
        },
        "program": "spl-token",
        "space": 82
      },
      "executable": false,
      "lamports": 332583048,
      "owner": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
      "rentEpoch": 18446744073709552000,
      "space": 82
    },
    {
      "data": {
        "parsed": {
          "info": {
            "epoch": 1113,
            "epochStartTimestamp": 1797123724,
            "leaderScheduleEpoch": 1114,
            "slot": 481064488,
            "unixTimestamp": 1797177072
          },
          "type": "clock"
        },
        "program": "sysvar",
        "space": 40
      },
      "executable": false,
      "lamports": 1169280,
      "owner": "Sysvar1111111111111111111111111111111111111",
      "rentEpoch": 18446744073709552000,
      "space": 40
    }
  ]
};
