/**
 * TEST FIXTURES ONLY. Never import from application code.
 *
 * Real responses from Solana mainnet RPC, captured 2026-12-10T12:22:44.565Z (read-only requests):
 * - getMultipleAccounts(jsonParsed) for the four Apple product mints, USDC and wrapped SOL, plus the
 *   Clock sysvar, at one slot.
 * - getBalance and getTokenAccountsByOwner (both token programs) for a freshly generated, empty
 *   address (no private key exists for it). No real person's wallet was read.
 * Kept verbatim so parsers are tested against real shapes.
 */

export const CAPTURED_EMPTY_OWNER = "86J8ExqdMHDvxuyMRjzU9meyBMt7UBQbC8tJ6L9YtMPE";

export const RPC_MINTS_WITH_CLOCK: unknown = {
  "context": {
    "apiVersion": "4.5.0-rc.1",
    "slot": 479797969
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
            "supply": "15376014249660"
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
            "supply": "1474675391300"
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
            "decimals": 6,
            "extensions": [
              {
                "extension": "metadataPointer",
                "state": {
                  "authority": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
                  "metadataAddress": "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8"
                }
              },
              {
                "extension": "permanentDelegate",
                "state": {
                  "delegate": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a"
                }
              },
              {
                "extension": "defaultAccountState",
                "state": {
                  "accountState": "initialized"
                }
              },
              {
                "extension": "pausableConfig",
                "state": {
                  "authority": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
                  "paused": false
                }
              },
              {
                "extension": "confidentialTransferMint",
                "state": {
                  "auditorElgamalPubkey": null,
                  "authority": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
                  "autoApproveNewAccounts": false
                }
              },
              {
                "extension": "transferHook",
                "state": {
                  "authority": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
                  "programId": null
                }
              },
              {
                "extension": "scaledUiAmountConfig",
                "state": {
                  "authority": "GAe134qhHiFRKJRR78KXZjqDeMSqHREiA52a2HWfcFSA",
                  "multiplier": "1.0005319922414877",
                  "newMultiplier": "1.0005319922414877",
                  "newMultiplierEffectiveTimestamp": 0
                }
              },
              {
                "extension": "tokenMetadata",
                "state": {
                  "additionalMetadata": [],
                  "mint": "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8",
                  "name": "Apple - Backpack Securities",
                  "symbol": "AAPL",
                  "updateAuthority": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
                  "uri": "https://trek-labs.github.io/heart-metadata/stocks/aapl.us.json"
                }
              }
            ],
            "freezeAuthority": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
            "isInitialized": true,
            "mintAuthority": "GAe134qhHiFRKJRR78KXZjqDeMSqHREiA52a2HWfcFSA",
            "supply": "347114826"
          },
          "type": "mint"
        },
        "program": "spl-token-2022",
        "space": 686
      },
      "executable": false,
      "lamports": 15714160,
      "owner": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
      "rentEpoch": 18446744073709552000,
      "space": 686
    },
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
            "decimals": 6,
            "freezeAuthority": "7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar",
            "isInitialized": true,
            "mintAuthority": "BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG",
            "supply": "8197615822067493"
          },
          "type": "mint"
        },
        "program": "spl-token",
        "space": 82
      },
      "executable": false,
      "lamports": 564001705209,
      "owner": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
      "rentEpoch": 18446744073709552000,
      "space": 82
    },
    {
      "data": {
        "parsed": {
          "info": {
            "decimals": 9,
            "freezeAuthority": null,
            "isInitialized": true,
            "mintAuthority": null,
            "supply": "0"
          },
          "type": "mint"
        },
        "program": "spl-token",
        "space": 82
      },
      "executable": false,
      "lamports": 1940114576421,
      "owner": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
      "rentEpoch": 18446744073709552000,
      "space": 82
    },
    {
      "data": {
        "parsed": {
          "info": {
            "epoch": 1110,
            "epochStartTimestamp": 1796845733,
            "leaderScheduleEpoch": 1111,
            "slot": 479797969,
            "unixTimestamp": 1796905365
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

export const RPC_EMPTY_BALANCE: unknown = {
  "context": {
    "apiVersion": "4.5.0-rc.1",
    "slot": 479797976
  },
  "value": 0
};

export const RPC_EMPTY_TOKEN_ACCOUNTS: unknown = {
  "context": {
    "slot": 479797984,
    "apiVersion": "4.4.2"
  },
  "value": []
};

export const RPC_EMPTY_TOKEN2022_ACCOUNTS: unknown = {
  "context": {
    "slot": 479797991,
    "apiVersion": "4.4.2"
  },
  "value": []
};
