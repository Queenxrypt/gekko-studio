# Gekko Studio catalogue evidence

Checked 2026-12-13 18:04 UTC by `scripts/catalogue-evidence.mjs`. Read-only: no wallet, transaction or purchase was involved.

## Sources

- CoinGecko: GET https://pro-api.coingecko.com/api/v3/rwas/{id}?tokens=true (Analyst API). Gives the Solana address, CoinGecko token ID, issuer and network count.
- Solana: Solana mainnet RPC getMultipleAccounts (jsonParsed, commitment confirmed) with the Clock sysvar, slot 481101676. Gives existence, token program, decimals, supply (zero or not), authorities and extensions.

## What this evidence shows, and what it does not

It shows that CoinGecko lists the token under this underlying asset with this exact Solana address and a named issuer, and that the address is an initialised Solana token mint with supply above zero.

It does not show that the issuer controls the token, legal rights, asset backing, redemption, issuer terms or anyone's eligibility to buy. Market data played no part in inclusion.

## Scope

These assets are the initial catalogue scope, chosen as familiar, actively traded examples. They are not every qualifying asset.

## Category check (inclusion check 3)

Excluded categories: pre-IPO company tokens; leveraged or inverse ETFs. Every token is screened individually against recorded, independent sources (`docs/research/category-sources-2026-12-13.json`). A token passes only when a source shows its underlying is a listed company stock, an ETF whose sponsor states a non-leveraged, non-inverse objective, or a physical commodity, and the token name (or a product-level source) identifies that underlying. The name screen is preliminary: no token passes on the absence of words such as "2x" or "pre-IPO" alone. Anything not shown is left unresolved and is not included.

### Category sources

- `nasdaq-symbol-directory`: Nasdaq Trader symbol directory (all securities listed on US exchanges, with exchange and ETF flag). https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqlisted.txt, https://www.nasdaqtrader.com/dynamic/SymDir/otherlisted.txt. Retrieved 2026-12-13. File Creation Time: 1211202618:01 (both files).
- `ssga-spy`: State Street, SPDR S&P 500 ETF Trust (SPY). https://www.ssga.com/us/en/intermediary/etfs/spdr-sp-500-etf-trust-spy. Retrieved 2026-12-13. Quote: "seeks to provide investment results that, before expenses, correspond generally to the price and yield performance of the S&P 500"
- `ssga-gld`: State Street, SPDR Gold Shares (GLD). https://www.ssga.com/us/en/intermediary/etfs/spdr-gold-shares-gld. Retrieved 2026-12-13. Quote: "is for the shares to reflect the performance of the price of gold bullion, less GLD's expenses"
- `invesco-qqq`: Invesco, Invesco QQQ ETF (QQQ), About. https://www.invesco.com/qqq-etf/en/about.html. Retrieved 2026-12-13. Quote: "Invesco QQQ ETF tracks the Nasdaq-100 Index"
- `backed-qqqx`: Backed Finance (xStocks), Nasdaq xStock (QQQx). https://assets.backed.fi/products/nasdaq-xstock. Retrieved 2026-12-13. Quote: "QQQx tracks the price of Invesco QQQ Trust (the underlying)."
- `backed-spyx`: Backed Finance (xStocks), SP500 xStock (SPYx). https://assets.backed.fi/products/sp500-xstock. Retrieved 2026-12-13. Quote: "SPYx tracks the price of SPDR S&P 500 ETF Trust (the underlying)."
- `backed-gldx`: Backed Finance (xStocks), Gold xStock (GLDx). https://assets.backed.fi/products/gold-xstock. Retrieved 2026-12-13. Quote: "GLDx tracks the price of SPDR Gold Shares (the underlying)."
- `paxos-paxg`: Paxos, PAX Gold (PAXG) product page. https://www.paxos.com/pax-gold. Retrieved 2026-12-13. Quote: "backed by one fine troy ounce of London Good Delivery gold"
- `paxg-site`: PAXG official site (paxg.com, linked from Paxos). https://www.paxg.com/. Retrieved 2026-12-13.
- `tenet-xaut`: TENET (formerly USDT0), Tether Gold (XAUT) asset page. https://usdt0.to/assets/xaut. Retrieved 2026-12-13. Quote: "backed 1:1 by physical gold in Swiss vaults"
- `tenet-xaut-solana`: TENET (formerly USDT0), Solana ecosystem page. https://usdt0.to/ecosystem/solana. Retrieved 2026-12-13. Quote: "1 token = 1 troy ounce of physical gold"
- `matrixdock-xaum`: Matrixdock, XAUm product page. https://www.matrixdock.com/xaum. Retrieved 2026-12-13. Quote: "Backed by 99.99% fine gold from refiners on the LBMA Good Delivery List, each token represents 1 troy oz."
- `dgld-home`: Gold Token SA (MKS PAMP group), DGLD home page. https://www.dgld.ch/. Retrieved 2026-12-13. Quote: "corresponding to one fine troy ounce of allocated LBMA-certified gold"
- `dgld-faq`: Gold Token SA, DGLD FAQ. https://www.dgld.ch/about-faq. Retrieved 2026-12-13. Quote: "DGLD is not a security"
- `vnx-vnxau`: VNX Commodities AG, VNXAU transparency page. https://vnx.li/vnxau-transparency.html. Retrieved 2026-12-13. Quote: "Each VNXAU token represents one gram of allocated physical gold held in vaults in Liechtenstein and Switzerland"

Future research candidates: on 13 December 2026 CoinGecko listed 786 underlying assets with at least one Solana token. The other 769 (535 with one Solana token, 234 with several) have not completed these checks. They are candidates for future research, not ineligible.

## Stocks

### Advanced Micro Devices

CoinGecko RWA ID `amd` · 3 included products from 3 issuers

#### AMD xStock (AMDX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `amd-xstock` |
| Solana mint | `XsXcJ6GZ9kVnjqGsjBnktRcuwMBmvKWh8S93RefZ1rF` |
| Networks CoinGecko tracks | 2 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Advanced Micro Devices, Inc. - Common Stock (AMD), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/amd?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### AMD (Ondo Tokenized Stock) (AMDON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `amd-ondo-tokenized-stock` |
| Solana mint | `14diAn5z8kjrKwSC8WLqvBqqe5YmihJhjxRxd8Z6ondo` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 1788344044) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Advanced Micro Devices, Inc. - Common Stock (AMD), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/amd?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Advanced Micro Devices (Backpack Securities) (AMD)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `advanced-micro-devices-backpack-securities` |
| Solana mint | `AMD8XwJXgQ9WV45Wyj9yFLejxzf2J6VM1PJY8bJEjeES` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `ByQt1hrWaQBAgQr4jpxuYSnJsYnM8nr4rX6gZrVTzz94` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Advanced Micro Devices, Inc. - Common Stock (AMD), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/amd?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Alphabet Class A

CoinGecko RWA ID `alphabet-class-a` · 4 included products from 4 issuers

#### Alphabet xStock (GOOGLX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `alphabet-xstock` |
| Solana mint | `XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0023772500603487 (new 1.0029181453141018 from unix 1796434200) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Alphabet Inc. - Class A Common Stock (GOOGL), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/alphabet-class-a?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Alphabet Class A (Ondo Tokenized Stock) (GOOGLON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `alphabet-class-a-ondo-tokenized-stock` |
| Solana mint | `bbahNA5vT9WJeYft8tALrH1LXWffjwqVoUbqYa1ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0030026190159078 (new 1.0030026190159078 from unix 1796605445) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Alphabet Inc. - Class A Common Stock (GOOGL), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/alphabet-class-a?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Alphabet (Backpack Securities) (GOOGL)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `alphabet-backpack-securities` |
| Solana mint | `GooGLMvZtJZXHdNZy95RUrAMCCKxV6ghK3qE5ddBgVm5` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `5F2gKYeRMwZQ1cvUo4NRedUY5CBs9znanVVgj98UQ5nQ` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0005396352704494 (new 1.0005396352704494 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Alphabet Inc. - Class A Common Stock (GOOGL), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/alphabet-class-a?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Alphabet Class A (Securitize Tokenized Stock) (GOOGL)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `alphabet-class-a-securitize-tokenized-stock` |
| Solana mint | `2qXFRgxeYUkc19JBAzRvZZReAhVTWFd31m9qM2C3a2GK` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `FX8voMHJWv5i2ZHSaBEK8DCuxw46bfs9JsB9uK6YdZFm` |
| Freeze authority | `FX8voMHJWv5i2ZHSaBEK8DCuxw46bfs9JsB9uK6YdZFm` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Alphabet Inc. - Class A Common Stock (GOOGL), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/alphabet-class-a?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Amazon

CoinGecko RWA ID `amazon` · 4 included products from 4 issuers

#### Amazon xStock (AMZNX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `amazon-xstock` |
| Solana mint | `Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Amazon.com, Inc. - Common Stock (AMZN), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/amazon?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Amazon (Ondo Tokenized Stock) (AMZNON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `amazon-ondo-tokenized-stock` |
| Solana mint | `14Tqdo8V1FhzKsE3W2pFsZCzYPQxxupXRcqw9jv6ondo` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 1792155555) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Amazon.com, Inc. - Common Stock (AMZN), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/amazon?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Amazon (Backpack Securities) (AMZN)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `amazon-backpack-securities` |
| Solana mint | `AMZNw7cwU9L9c7ewZXxTws2PwQYxBGm2Rxg3FLDBJz9B` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `6Ro9yiocDedH5orev4v5W5rg9GjuWMrtH3MQEUoCnbCw` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Amazon.com, Inc. - Common Stock (AMZN), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/amazon?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Amazon (Securitize Tokenized Stock) (AMZN)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `amazon-securitize-tokenized-stock` |
| Solana mint | `8kVtvtb8cj512xeweEchkNVUccvcXq2Yo7CvDPZpytBP` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `5qJBojgj8ivykfMEAYFrUpsxNnS2aBbrFyeN91G9tenN` |
| Freeze authority | `5qJBojgj8ivykfMEAYFrUpsxNnS2aBbrFyeN91G9tenN` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Amazon.com, Inc. - Common Stock (AMZN), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/amazon?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Apple

CoinGecko RWA ID `apple` · 4 included products from 4 issuers

#### Apple xStock (AAPLX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `apple-xstock` |
| Solana mint | `XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0032690125398187 (new 1.0038023030588032 from unix 1794447000) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Apple Inc. - Common Stock (AAPL), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/apple?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Apple (Ondo Tokenized Stock) (AAPLON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `apple-ondo-tokenized-stock` |
| Solana mint | `123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0039083015136119 (new 1.0039083015136119 from unix 1794445444) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Apple Inc. - Common Stock (AAPL), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/apple?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Apple (Backpack Securities) (AAPL)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `apple-backpack-securities` |
| Solana mint | `AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `GAe134qhHiFRKJRR78KXZjqDeMSqHREiA52a2HWfcFSA` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.000532007839362 (new 1.000532007839362 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Apple Inc. - Common Stock (AAPL), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/apple?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Apple (Securitize Tokenized Stock) (AAPL)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `apple-securitize-tokenized-stock` |
| Solana mint | `3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `AQYBEemPzcKpSYne3ZuB6pSjYMFDjwuvDhnskZSS8Upp` |
| Freeze authority | `AQYBEemPzcKpSYne3ZuB6pSjYMFDjwuvDhnskZSS8Upp` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Apple Inc. - Common Stock (AAPL), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/apple?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Broadcom

CoinGecko RWA ID `broadcom` · 3 included products from 3 issuers

#### Broadcom xStock (AVGOX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `broadcom-xstock` |
| Solana mint | `XsgSaSvNSqLTtFuyWPBhK9196Xb9Bbdyjj4fH3cPJGo` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0048837684862768 (new 1.0061623180646875 from unix 1789777800) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Broadcom Inc. - Common Stock (AVGO), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/broadcom?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Broadcom (Ondo Tokenized Stock) (AVGOON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `broadcom-ondo-tokenized-stock` |
| Solana mint | `1FWZtdWN7y38BSXGzbs8D6Shk88oL9atDNgbVz9ondo` |
| Networks CoinGecko tracks | 3 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0064144944280127 (new 1.0064144944280127 from unix 1789949045) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Broadcom Inc. - Common Stock (AVGO), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/broadcom?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Broadcom (Backpack Securities) (AVGO)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `broadcom-backpack-securities` |
| Solana mint | `AVGoo4BQGsEfAmu4HU2deZTaTmLoqB3q3EzKXqAANGYD` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `3hJiyR3zji24e4hC3Wb8v9dP8gGEE7RzcfWbHS1Q7AEx` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Broadcom Inc. - Common Stock (AVGO), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/broadcom?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Circle Internet Group

CoinGecko RWA ID `circle-internet-group` · 3 included products from 3 issuers

#### Circle xStock (CRCLX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `circle-xstock` |
| Solana mint | `XsueG8BtpquVJX9LVLLEGuViXUungE6WmK5YZ3p3bd1` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Circle Internet Group, Inc. Class A Common Stock (CRCL), listed on NYSE per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/circle-internet-group?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Circle Internet Group (Ondo Tokenized Stock) (CRCLON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `circle-internet-group-ondo-tokenized-stock` |
| Solana mint | `6xHEyem9hmkGtVq6XGCiQUGpPsHBaoYuYdFNZa5ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 1789754055) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Circle Internet Group, Inc. Class A Common Stock (CRCL), listed on NYSE per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/circle-internet-group?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Circle Internet Group (Securitize Tokenized Stock) (CRCL)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `circle-internet-group-securitize-tokenized-stock` |
| Solana mint | `8NxJNxfZKW2ST1ZmNbthRoHbXB9yB4Gi7V7vVV3KH38h` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `FFicUA2br6ymkv5ydF48JpEo2m7qQXDCZVjxnabPtSR5` |
| Freeze authority | `FFicUA2br6ymkv5ydF48JpEo2m7qQXDCZVjxnabPtSR5` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Circle Internet Group, Inc. Class A Common Stock (CRCL), listed on NYSE per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/circle-internet-group?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Circle Internet Group (Backpack Securities) (CRCL) (EXCLUDED)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `circle-internet-group-backpack-securities` |
| Solana mint | `CRCL4kkDNmBCRjfrKJGqSnx7UsboEnjFpTTEvs5KmNmi` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply ZERO |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `BMKgBuHLq9sFanNYXzozXpDQDK6FrsTisZLp8iFMrBHi` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Circle Internet Group, Inc. Class A Common Stock (CRCL), listed on NYSE per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/circle-internet-group?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Not included: Supply is 0. |

### Coinbase

CoinGecko RWA ID `coinbase` · 3 included products from 3 issuers

#### Coinbase xStock (COINX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `coinbase-xstock` |
| Solana mint | `Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Coinbase Global, Inc. - Class A Common Stock (COIN), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/coinbase?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Coinbase (Ondo Tokenized Stock) (COINON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `coinbase-ondo-tokenized-stock` |
| Solana mint | `5u6KDiNJXxX4rGMfYT4BApZQC5CuDNrG6MHkwp1ondo` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 1792155555) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Coinbase Global, Inc. - Class A Common Stock (COIN), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/coinbase?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Coinbase (Backpack Securities) (COIN)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `coinbase-global-backpack-securities` |
| Solana mint | `CoiNzDC8qN2NiBy4ExBPHyVRFNq8J3Pvubq4HurSiVNq` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `9Kozg43xGpmcndDXBjq1yCjZakDMCymJH7BsHEccng3y` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Coinbase Global, Inc. - Class A Common Stock (COIN), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/coinbase?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Meta Platforms

CoinGecko RWA ID `meta-platforms` · 4 included products from 4 issuers

#### Meta xStock (METAX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `meta-xstock` |
| Solana mint | `Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0028515433272898 (new 1.0033877378486384 from unix 1797039000) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Meta Platforms, Inc. - Class A Common Stock (META), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/meta-platforms?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Meta Platforms (Ondo Tokenized Stock) (METAON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `meta-platforms-ondo-tokenized-stock` |
| Solana mint | `fDxs5y12E7x7jBwCKBXGqt71uJmCWsAQ3Srkte6ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0028269183053495 (new 1.0028269183053495 from unix 1792155555) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Meta Platforms, Inc. - Class A Common Stock (META), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/meta-platforms?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Meta Platforms (Backpack Securities) (META)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `meta-platforms-backpack-securities` |
| Solana mint | `METAaH6MMZZgy2CTEJq3QdNi7AFVTV3NxHFBfFgLEDd` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `91S1EuZPHQmwnd9FGtoxsNZFJ35eJ2MNkLZbZfeAgxjS` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0005343414611687 (new 1.0005343414611687 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Meta Platforms, Inc. - Class A Common Stock (META), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/meta-platforms?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Meta Platforms (Securitize Tokenized Stock) (META)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `meta-platforms-securitize-tokenized-stock` |
| Solana mint | `3jVWyof7Ks14Kpd4GmKk6c8ktErxPMEwD9XR2VfJKeu1` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `HytLpuUK1ij82zDTjaUo7X8jPzGMwkqAQkvyWxjjd9Y9` |
| Freeze authority | `HytLpuUK1ij82zDTjaUo7X8jPzGMwkqAQkvyWxjjd9Y9` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Meta Platforms, Inc. - Class A Common Stock (META), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/meta-platforms?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Microsoft

CoinGecko RWA ID `microsoft` · 3 included products from 3 issuers

#### Microsoft xStock (MSFTX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `microsoft-xstock` |
| Solana mint | `XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0059033904787456 (new 1.0072609810787718 from unix 1795051800) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Microsoft Corporation - Common Stock (MSFT), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/microsoft?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Microsoft (Ondo Tokenized Stock) (MSFTON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `microsoft-ondo-tokenized-stock` |
| Solana mint | `FRmH6iRkMr33DLG6zVLR7EM4LojBFAuq6NtFzG6ondo` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.007075889996227 (new 1.007075889996227 from unix 1795050244) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Microsoft Corporation - Common Stock (MSFT), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/microsoft?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Microsoft (Securitize Tokenized Stock) (MSFT)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `microsoft-securitize-tokenized-stock` |
| Solana mint | `6V4gLu7aC63e6CTEJXu71wtx5FMrZ3FQoST7UXXqgPuQ` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `2mEXCoqBgTijpkWFdTmi4dDAPAATnqop1w8iXP89LvoR` |
| Freeze authority | `2mEXCoqBgTijpkWFdTmi4dDAPAATnqop1w8iXP89LvoR` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Microsoft Corporation - Common Stock (MSFT), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/microsoft?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Nvidia

CoinGecko RWA ID `nvidia` · 4 included products from 4 issuers

#### NVIDIA xStock (NVDAX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `nvidia-xstock` |
| Solana mint | `Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh` |
| Networks CoinGecko tracks | 10 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.001701196801074 (new 1.0028200945446666 from unix 1796175000) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is NVIDIA Corporation - Common Stock (NVDA), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/nvidia?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### NVIDIA (Ondo Tokenized Stock) (NVDAON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `nvidia-ondo-tokenized-stock` |
| Solana mint | `gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0028331738274692 (new 1.0028331738274692 from unix 1796173444) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is NVIDIA Corporation - Common Stock (NVDA), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/nvidia?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Nvidia (Backpack Securities) (NVDA)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `nvidia-backpack-securities` |
| Solana mint | `NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `FYpBQQogCrLhsJF9j22XkMngQekjX41weHbEZvktwzov` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0011170105424716 (new 1.0011170105424716 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is NVIDIA Corporation - Common Stock (NVDA), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/nvidia?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### NVIDIA (Securitize Tokenized Stock) (NVDA)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `nvdia-securitize-tokenized-stock` |
| Solana mint | `6yqHep7MGiy3tTkQv54BkjiATGdVszWZCp36j1VPCsF3` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `8WP8xVrxNmVsGi7WJNG2WHi16rRTFfZAapTyzkuLJTac` |
| Freeze authority | `8WP8xVrxNmVsGi7WJNG2WHi16rRTFfZAapTyzkuLJTac` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is NVIDIA Corporation - Common Stock (NVDA), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/nvidia?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Palantir Technologies

CoinGecko RWA ID `palantir-technologies` · 4 included products from 4 issuers

#### Palantir Technologies (Ondo Tokenized Stock) (PLTRON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `palantir-technologies-ondo-tokenized-stock` |
| Solana mint | `HfsnTS5qtdStwec9DfBrunRqnAMYMMz1kjv9Hu9ondo` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 1792155555) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Palantir Technologies Inc. - Class A Common Stock (PLTR), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/palantir-technologies?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Palantir xStock (PLTRX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `palantir-xstock` |
| Solana mint | `XsoBhf2ufR8fTyNSjqfU71DYGaE6Z3SUGAidpzriAA4` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Palantir Technologies Inc. - Class A Common Stock (PLTR), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/palantir-technologies?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Palantir (Securitize Tokenized Stock) (PLTR)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `palantir-securitize-tokenized-stock` |
| Solana mint | `hRhNSeHmMDuUntu44WSu5D25gy8R35ctw3UG3HeCHKi` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `4DVPr9BBJd4Qoe48p7dA9LdBLbLRmYuMV6PSnqU5QKyK` |
| Freeze authority | `4DVPr9BBJd4Qoe48p7dA9LdBLbLRmYuMV6PSnqU5QKyK` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Palantir Technologies Inc. - Class A Common Stock (PLTR), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/palantir-technologies?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Palantir Technologies (Backpack Securities) (PLTR)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `palantir-technologies-backpack-securities` |
| Solana mint | `PLTRu9F7TDWqMePPuRSopGFm2tQbrYtiJsFpHQJjafF` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `6JPK7sqdkDrLQFXiX56odHDk9q62wkpLAzkNhQxmTRSr` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Palantir Technologies Inc. - Class A Common Stock (PLTR), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/palantir-technologies?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Strategy

CoinGecko RWA ID `microstrategy` · 3 included products from 3 issuers

#### MicroStrategy xStock (MSTRX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `microstrategy-xstock` |
| Solana mint | `XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Strategy Inc - Class A Common Stock (MSTR), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/microstrategy?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### MicroStrategy (Ondo Tokenized Stock) (MSTRON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `microstrategy-ondo-tokenized-stock` |
| Solana mint | `FSz4ouiqXpHuGPcpacZfTzbMjScoj5FfzHkiyu2ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 1788344044) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Strategy Inc - Class A Common Stock (MSTR), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/microstrategy?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Strategy (Backpack Securities) (MSTR)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `strategy-backpack-securities` |
| Solana mint | `MSTRdWXMeZxdE8osAQy3fA4rvTY5rgummDSMEx6U7Nz` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `BQ27XhAatVvhHqMCKbfDXaq1Yj7UxDpJm1gDhn8kon2N` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Strategy Inc - Class A Common Stock (MSTR), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/microstrategy?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### Tesla

CoinGecko RWA ID `tesla` · 4 included products from 4 issuers

#### Tesla xStock (TSLAX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `tesla-xstock` |
| Solana mint | `XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Tesla, Inc.  - Common Stock (TSLA), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/tesla?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Tesla (Ondo Tokenized Stock) (TSLAON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `tesla-ondo-tokenized-stock` |
| Solana mint | `KeGv7bsfR4MheC1CkmnAVceoApjrkvBhHYjWb67ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 1792155555) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Tesla, Inc.  - Common Stock (TSLA), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/tesla?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Tesla (Backpack Securities) (TSLA)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `tesla-backpack-securities` |
| Solana mint | `TSLAqBbv4CNCnzWFeB7LmydAyEiNMJtve7DYKLpdK4S` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `4HAAPwMQuawnhU2dDRQD9UXLKBEebd4riv5ATUZUcRTa` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Tesla, Inc.  - Common Stock (TSLA), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/tesla?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Tesla (Securitize Tokenized Stock) (TSLA)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Securitize (`securitize-ecosystem`) |
| CoinGecko token ID | `tesla-securitize-tokenized-stock` |
| Solana mint | `HMgreFGFGZswE8L2zF2hNeWaSunwFAV93gWiTB9tjFUv` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `8oeRLexjxYP8KBWTdT3gNrCDnDeguNXVSCTN5eDVRkBh` |
| Freeze authority | `8oeRLexjxYP8KBWTdT3gNrCDnDeguNXVSCTN5eDVRkBh` |
| Extensions | metadataPointer, pausableConfig, defaultAccountState, permanentDelegate, scaledUiAmountConfig, tokenMetadata |
| Default account state | frozen |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | stock |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Tesla, Inc.  - Common Stock (TSLA), listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag N), so this is not a pre-IPO company token. Leveraged/inverse ETF category does not apply. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory` |
| Source and date | CoinGecko /rwas/tesla?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

## ETFs

### Invesco QQQ ETF

CoinGecko RWA ID `invesco-qqq-etf` · 3 included products from 3 issuers

#### Nasdaq xStock (QQQX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `nasdaq-xstock` |
| Solana mint | `Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0027250296551051 (new 1.0034560758968376 from unix 1789858800) |
| CoinGecko asset type | etf |
| Name screen (preliminary) | No flagged terms; name does not identify the underlying |
| Category check | PASS: Underlying is Invesco QQQ Trust, Series 1 (QQQ), an ETF listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "Invesco QQQ ETF tracks the Nasdaq-100 Index". No leveraged or inverse objective. The token name does not identify the underlying; the issuer states: "QQQx tracks the price of Invesco QQQ Trust (the underlying)." Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory`, `invesco-qqq`, `backed-qqqx` |
| Source and date | CoinGecko /rwas/invesco-qqq-etf?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Invesco QQQ ETF (Ondo Tokenized ETF) (QQQON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `invesco-qqq-etf-ondo-tokenized-etf` |
| Solana mint | `HrYNm6jTQ71LoFphjVKBTdAE4uja7WsmLG8VxB8ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0040824301802083 (new 1.0040824301802083 from unix 1789949045) |
| CoinGecko asset type | etf |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Invesco QQQ Trust, Series 1 (QQQ), an ETF listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "Invesco QQQ ETF tracks the Nasdaq-100 Index". No leveraged or inverse objective. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory`, `invesco-qqq` |
| Source and date | CoinGecko /rwas/invesco-qqq-etf?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Invesco QQQ Trust (Backpack Securities) (QQQ)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `invesco-qqq-trust-backpack-securities` |
| Solana mint | `QQQvDYxG7g11Rr4rnaJqDddmP9ocH74YhE3mDaG37R9` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `6J33TC7swgokPKkYUYt43vrGVCGuMWh1TR97Z2XwCCM3` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | etf |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is Invesco QQQ Trust, Series 1 (QQQ), an ETF listed on Nasdaq per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "Invesco QQQ ETF tracks the Nasdaq-100 Index". No leveraged or inverse objective. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory`, `invesco-qqq` |
| Source and date | CoinGecko /rwas/invesco-qqq-etf?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### SPDR Gold Shares

CoinGecko RWA ID `spdr-gold-shares` · 2 included products from 2 issuers

#### SPDR Gold Shares (Ondo Tokenized) (GLDON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `spdr-gold-shares-ondo-tokenized` |
| Solana mint | `hWfiw4mcxT8rnNFkk6fsCQSxoxgZ9yVhB6tyeVcondo` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 1788344044) |
| CoinGecko asset type | etf |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is SPDR Gold Shares (GLD), an ETF listed on NYSE Arca per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "is for the shares to reflect the performance of the price of gold bullion, less GLD's expenses". No leveraged or inverse objective. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory`, `ssga-gld` |
| Source and date | CoinGecko /rwas/spdr-gold-shares?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Gold xStock (GLDX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `gold-xstock` |
| Solana mint | `Xsv9hRk1z5ystj9MhnA7Lq4vjSsLwzL2nxrwmwtD3re` |
| Networks CoinGecko tracks | 4 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | etf |
| Name screen (preliminary) | No flagged terms; name does not identify the underlying |
| Category check | PASS: Underlying is SPDR Gold Shares (GLD), an ETF listed on NYSE Arca per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "is for the shares to reflect the performance of the price of gold bullion, less GLD's expenses". No leveraged or inverse objective. The token name does not identify the underlying; the issuer states: "GLDx tracks the price of SPDR Gold Shares (the underlying)." Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory`, `ssga-gld`, `backed-gldx` |
| Source and date | CoinGecko /rwas/spdr-gold-shares?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

### SPDR S&P 500 ETF Trust

CoinGecko RWA ID `spdr-s-p-500-etf-trust` · 3 included products from 3 issuers

#### SP500 xStock (SPYX)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | xStocks (`xstocks-ecosystem`) |
| CoinGecko token ID | `sp500-xstock` |
| Solana mint | `XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 8 |
| Mint authority | `7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj` |
| Freeze authority | `JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, scaledUiAmountConfig, pausableConfig, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0057321559499792 (new 1.007474126658766 from unix 1793454300) |
| CoinGecko asset type | etf |
| Name screen (preliminary) | No flagged terms; name does not identify the underlying |
| Category check | PASS: Underlying is State Street SPDR S&P 500 ETF Trust (SPY), an ETF listed on NYSE Arca per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "seeks to provide investment results that, before expenses, correspond generally to the price and yield performance of the S&P 500". No leveraged or inverse objective. The token name does not identify the underlying; the issuer states: "SPYx tracks the price of SPDR S&P 500 ETF Trust (the underlying)." Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory`, `ssga-spy`, `backed-spyx` |
| Source and date | CoinGecko /rwas/spdr-s-p-500-etf-trust?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### SPDR S&P 500 ETF (Ondo Tokenized ETF) (SPYON)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Ondo Finance (`ondo-tokenized-assets`) |
| CoinGecko token ID | `spdr-s-p-500-etf-ondo-tokenized-etf` |
| Solana mint | `k18WJUULWheRkSpSquYGdNNmtuE2Vbw1hpuUi92ondo` |
| Networks CoinGecko tracks | 5 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD` |
| Freeze authority | `51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK` |
| Extensions | scaledUiAmountConfig, metadataPointer, pausableConfig, defaultAccountState, confidentialTransferMint, transferHook, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1.0094730727840426 (new 1.0094730727840426 from unix 1792155555) |
| CoinGecko asset type | etf |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is State Street SPDR S&P 500 ETF Trust (SPY), an ETF listed on NYSE Arca per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "seeks to provide investment results that, before expenses, correspond generally to the price and yield performance of the S&P 500". No leveraged or inverse objective. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory`, `ssga-spy` |
| Source and date | CoinGecko /rwas/spdr-s-p-500-etf-trust?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### State Street SPDR S&P 500 ETF Trust (Backpack Securities) (SPY)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Backpack Securities (`backpack-securities-ecosystem`) |
| CoinGecko token ID | `state-street-spdr-s-p-500-etf-trust-backpack-securities` |
| Solana mint | `SPYBo66VJPFjh1pXMb9Le53kDYWTK1zzYVDeVRWtsbi` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `DRABw25HE4p2RQSG9QPEUGjRCfSR7NsnDgH7ZWhuruU5` |
| Freeze authority | `2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a` |
| Extensions | metadataPointer, permanentDelegate, defaultAccountState, pausableConfig, confidentialTransferMint, transferHook, scaledUiAmountConfig, tokenMetadata |
| Default account state | initialized |
| Scaled UI multiplier | 1 (new 1 from unix 0) |
| CoinGecko asset type | etf |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Underlying is State Street SPDR S&P 500 ETF Trust (SPY), an ETF listed on NYSE Arca per the Nasdaq Trader symbol directory (ETF flag Y). Sponsor states: "seeks to provide investment results that, before expenses, correspond generally to the price and yield performance of the S&P 500". No leveraged or inverse objective. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `nasdaq-symbol-directory`, `ssga-spy` |
| Source and date | CoinGecko /rwas/spdr-s-p-500-etf-trust?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

## Commodities

### Gold

CoinGecko RWA ID `gold` · 5 included products from 5 issuers

#### PAX Gold (PAXG)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Paxos Global (`paxos-ecosystem`) |
| CoinGecko token ID | `pax-gold` |
| Solana mint | `5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW` |
| Networks CoinGecko tracks | 3 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 6 |
| Mint authority | `vrmi2ELTKnUYZnNMiv6nkZv5SKptA2uu9nFSYrehgj1` |
| Freeze authority | `2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk` |
| Extensions | mintCloseAuthority, permanentDelegate, transferFeeConfig, confidentialTransferMint, confidentialTransferFeeConfig, transferHook, metadataPointer, tokenMetadata |
| CoinGecko asset type | commodity |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Paxos, PAX Gold (PAXG) product page states: "backed by one fine troy ounce of London Good Delivery gold" (one fine troy ounce per token). Physical gold is neither a company token nor an ETF, so neither excluded category applies. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `paxos-paxg`, `paxg-site` |
| Source and date | CoinGecko /rwas/gold?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Tether Gold Tokens (XAUT0)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Tether (`tether-ecosystem`) |
| CoinGecko token ID | `tether-gold-tokens` |
| Solana mint | `AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P` |
| Networks CoinGecko tracks | 14 |
| Onchain | mint, initialised, supply above zero |
| Token program | SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) |
| Decimals | 6 |
| Mint authority | `9FJsE8HkoJgxbbydk2R1Gc3hUruNJWwXR6AKYZWWY7Sy` |
| Freeze authority | `9FJsE8HkoJgxbbydk2R1Gc3hUruNJWwXR6AKYZWWY7Sy` |
| Extensions | None |
| CoinGecko asset type | commodity |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: TENET (formerly USDT0), Solana ecosystem page states: "1 token = 1 troy ounce of physical gold" (one troy ounce per token). Physical gold is neither a company token nor an ETF, so neither excluded category applies. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `tenet-xaut-solana`, `tenet-xaut` |
| Source and date | CoinGecko /rwas/gold?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Matrixdock Gold (XAUM)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Matrixdock (`matrixdock-ecosystem`) |
| CoinGecko token ID | `matrixdock-gold` |
| Solana mint | `5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB` |
| Networks CoinGecko tracks | 12 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB` |
| Freeze authority | `5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB` |
| Extensions | metadataPointer, permanentDelegate, transferFeeConfig, pausableConfig, tokenMetadata |
| CoinGecko asset type | commodity |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Matrixdock, XAUm product page states: "Backed by 99.99% fine gold from refiners on the LBMA Good Delivery List, each token represents 1 troy oz." (one troy ounce per token). Physical gold is neither a company token nor an ETF, so neither excluded category applies. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `matrixdock-xaum` |
| Source and date | CoinGecko /rwas/gold?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### Digital Gold (DGLD)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | MKS PAMP (`mks-pamp-ecosystem`) |
| CoinGecko token ID | `gold-token-sa-dgld-tokenized-gold` |
| Solana mint | `dg1dmo6NZNagkwB6EAfUeaco6CFXFLRhb1KCrsqXTVz` |
| Networks CoinGecko tracks | 3 |
| Onchain | mint, initialised, supply above zero |
| Token program | Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| Decimals | 9 |
| Mint authority | `6pxf2QMUHRSMyRnso6RyEMgSTkafjA6ptpxFVy3rWzVv` |
| Freeze authority | `43q5VC58Hr5GRGjWVDKKT51k1Sq1QxtyV9KNzJgxieSA` |
| Extensions | permanentDelegate, transferFeeConfig, pausableConfig |
| CoinGecko asset type | commodity |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: Gold Token SA (MKS PAMP group), DGLD home page states: "corresponding to one fine troy ounce of allocated LBMA-certified gold" (one fine troy ounce per token). Physical gold is neither a company token nor an ETF, so neither excluded category applies. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `dgld-home`, `dgld-faq` |
| Source and date | CoinGecko /rwas/gold?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### VNX Gold (VNXAU)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | VNX (`vnx-commodities-ag-ecosystem`) |
| CoinGecko token ID | `vnx-gold` |
| Solana mint | `9TPL8droGJ7jThsq4momaoz6uhTcvX2SeMqipoPmNa8R` |
| Networks CoinGecko tracks | 6 |
| Onchain | mint, initialised, supply above zero |
| Token program | SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) |
| Decimals | 9 |
| Mint authority | `9GpoNWNZ8ZLEh8rKKQ358bngFWHmc6nKVcQ9SzCfvRmw` |
| Freeze authority | `9GpoNWNZ8ZLEh8rKKQ358bngFWHmc6nKVcQ9SzCfvRmw` |
| Extensions | None |
| CoinGecko asset type | commodity |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | PASS: VNX Commodities AG, VNXAU transparency page states: "Each VNXAU token represents one gram of allocated physical gold held in vaults in Liechtenstein and Switzerland" (one gram per token). Physical gold is neither a company token nor an ETF, so neither excluded category applies. Name screen (preliminary only): no excluded-category terms. |
| Category sources | `vnx-vnxau` |
| Source and date | CoinGecko /rwas/gold?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Included |

#### JP Gold Coin (JPGC) (EXCLUDED)

| Field | Value |
|---|---|
| Issuer (CoinGecko) | Japaul (`japaul-ltd-ecosystem`) |
| CoinGecko token ID | `jp-gold-coin` |
| Solana mint | `JPGCPKWfGCEMRraSKhsCcn1qvs7qVaLjmq6ihveXn62` |
| Networks CoinGecko tracks | 1 |
| Onchain | mint, initialised, supply above zero |
| Token program | SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) |
| Decimals | 8 |
| Mint authority | `EXaAZb6fmaCL3V3SXKLJZE6ZnBJABF4tucgkqHe8YBr3` |
| Freeze authority | `5UgJaGp1SYipxixJXfSo3cuN2EAXu66zmrBUFCeyFR9D` |
| Extensions | None |
| CoinGecko asset type | commodity |
| Name screen (preliminary) | No flagged terms; name identifies the underlying |
| Category check | UNRESOLVED: No issuer source could be read on 2026-12-13: https://jpgoldcoin.app/ returned 404 ('Application not found'); https://japaulgold.com/ and https://www.japaulgold.com/ did not resolve; the whitepaper at https://whitepaper.jpgoldcoin.app/ is an image-only PDF that could not be read here. Stays outside the catalogue until researched. |
| Category sources | None |
| Source and date | CoinGecko /rwas/gold?tokens=true and Solana slot 481101676, 2026-12-13 |
| Status | Not included: Category check unresolved: No issuer source could be read on 2026-12-13: https://jpgoldcoin.app/ returned 404 ('Application not found'); https://japaulgold.com/ and https://www.japaulgold.com/ did not resolve; the whitepaper at https://whitepaper.jpgoldcoin.app/ is an image-only PDF that could not be read here. Stays outside the catalogue until researched. |

## Totals

17 assets, 61 Solana tokens checked, 59 included, 2 not included.
