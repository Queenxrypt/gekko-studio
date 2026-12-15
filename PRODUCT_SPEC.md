# Gekko Studio

## Product specification

**Hackathon:** CoinGecko API x Superteam.fun Long Tail 2026\
**Product:** Gekko Studio\
**Category:** Consumer-facing tokenised real-world asset marketplace and interactive investment Studio\
**Network focus:** Solana\
**Core data provider:** CoinGecko API\
**Document status:** Source of truth for agreed product behaviour and scope

---

## 1. Product overview

Gekko Studio brings tokenised real-world assets into one place. People can discover familiar underlying assets, understand the tokenised products and issuers associated with them, compare those products, build and experiment with portfolio allocations in an interactive Studio, preview individual purchases, and track holdings in a connected Solana wallet.

The product combines two connected experiences:

- **Marketplace:** discovery, research and comparison of tokenised real-world asset products.
- **Studio:** an interactive workspace for creating, adjusting and comparing portfolio allocations before deciding whether to act.

Trade and Portfolio connect research and planning to supported Solana assets and a user's wallet. The core discovery, comparison and Studio experience must remain useful without wallet connection.

Gekko Studio does not issue assets, custody funds, provide legal or investment advice, or imply that every listed product can be purchased by every user.

## 2. Problem and product opportunity

Tokenised exposure to familiar real-world assets is spread across issuers, networks, products and trading venues. One underlying asset can have multiple tokenised representations with different issuers, market conditions, liquidity, legal structures, transfer rules and restrictions. Users have to assemble this picture themselves.

Gekko Studio starts with the familiar underlying asset, then helps users understand the different tokenised products associated with it. It brings research, comparison, portfolio experimentation and a carefully gated path to a supported Solana purchase into one coherent experience.

Competitor overlap is not a reason to remove a useful feature. Study existing products to understand user expectations and identify ways to improve quality, clarity and usefulness. Do not change direction merely because another product offers a similar capability.

## 3. Target users

### Primary users
People interested in tokenised real-world assets who want a clear, approachable way to research products, compare issuers and plan exposure.

### Secondary users
Existing Solana users who hold or want to acquire supported tokenised assets and want to understand their holdings.

### Experience principles
- Do not assume users already understand crypto, wallets, token standards or market terminology.
- Let users browse, search, compare and experiment without connecting a wallet.
- Request wallet connection only for wallet-specific information or a transaction.
- Explain unfamiliar concepts in context, without overwhelming the interface.

## 4. Product structure

The product has five primary sections. Keep these names and responsibilities consistent throughout navigation, documentation and implementation.

1. **Discover:** explore underlying assets and their tokenised products.
2. **Compare:** compare products and issuers associated with an underlying asset.
3. **Studio:** create and experiment with portfolio allocations and scenarios.
4. **Trade:** review and, where permitted and supported, acquire an individual tokenised product.
5. **Portfolio:** view actual holdings from a connected Solana wallet.

Navigation and footer (December 14, 2026):
- Desktop (1024 px and up): a sticky bar across the top with the logo on the left, the five sections on the right and the current section highlighted. It replaces the left sidebar.
- Mobile and tablet: a logo bar at the top and the five sections in a fixed bar at the bottom.
- The header has no wallet control. Wallets are connected in Trade and Portfolio only.
- Every page ends with one footer in three parts. Explore links to the five sections. About Gekko says what it is and that it never holds users' tokens. Information has key terms, risk, the difference between being listed and being approved for purchase, and data sources. It has no Terms or Privacy links, because those pages do not exist.

## 5. Core user journey

1. Discover an underlying asset, for example Apple.
2. Open its detail view and understand the underlying asset and the tokenised products linked to it.
3. Compare products from different issuers, networks and venues.
4. Add selected products to the Studio.
5. Set a target portfolio value and adjust allocations.
6. Compare portfolio configurations and inspect issuer/category concentration.
7. Review a purchase preview for an individual product.
8. Connect a Solana wallet only when the user chooses a wallet-specific action.
9. Request a live Jupiter order/quote for a supported candidate.
10. Permit a transaction only when all technical, market, issuer and user-specific checks pass and the user explicitly approves the transaction.
11. Refresh actual wallet holdings after a confirmed transaction.

A Studio allocation is a plan, not an onchain basket. A multi-product allocation preview must never be represented as a single atomic purchase. Any acquisition is an individual swap, one product at a time.

## 6. Functional requirements

### 6.1 Discover

Purpose: help users find underlying assets and understand which tokenised products exist.

Requirements:
- Browse by supported asset category.
- Search by underlying asset, issuer or tokenised product where the data supports it.
- Group tokenised products under their underlying asset where the relationship is supported by CoinGecko data or a documented mapping.
- Show concise asset cards with relevant market context and accurate availability status.
- Allow users to open details and add products to Compare or Studio.
- Support broad discovery, with deeper Solana verification for a smaller curated set.

Use distinct states. A product can be:
- Listed/tracked by CoinGecko.
- Identified as a tokenised product.
- Mapped to a Solana mint.
- On-chain mint verified.
- Supported by a live Jupiter route.
- Passed the app's purchase checks.

These states are not interchangeable. Never label a product buyable merely because it appears in CoinGecko or Jupiter data.

Hero copy, approved verbatim (December 14, 2026): "Discover real-world assets on Solana." and "Explore tokenised stocks, ETFs and commodities. Understand the assets behind each token, compare products and make informed decisions."

Discover itself stays simple (December 14, 2026): asset name and artwork, "Tokenised market price" with its 24h change, a short description, the available products and a "View asset" cue (the whole card is the link). It shows no purchase-check results, mapping records or purchase-blocked labels. Restrictions, issuer controls, redeeming limits and risks are in product details, with the mint and evidence in a collapsed section.

**Inclusion rule (permanent).** An underlying asset qualifies for the Discover catalogue when at least one of its tokenised products passes all four required checks:
1. CoinGecko lists the product's exact Solana address under that underlying asset, with a named issuer.
2. The address is an initialised Solana token mint (SPL Token or Token-2022) with supply above zero.
3. The product is not in an excluded category. Currently excluded: pre-IPO company tokens and leveraged or inverse ETFs. Each product is screened individually against recorded, independent sources: a public listing source showing the underlying company's stock is listed (so the token is not pre-IPO), or for an ETF a listing source plus the fund sponsor's own stated objective showing it is not leveraged or inverse. If the token's name does not identify its underlying, a product-level source from the issuer is also required. A name screen for words such as "2x", "leveraged" or "pre-IPO" is a preliminary signal only: no product passes on the absence of such words. A product without these sources stays unresolved and is not included until it has been researched.
4. The evidence is recorded in the project with its source and date.

One qualifying product is enough. There is no minimum number of products or issuers. Passing these checks says nothing about issuer terms, user eligibility or purchase: every product stays subject to the purchase checks in §10.

**Initial catalogue scope (December 13, 2026).** The first implementation covers 17 underlying assets and 59 products, chosen as familiar, actively traded examples. They are not the complete set of qualifying Solana tokenised assets. On December 13, 2026, CoinGecko listed 786 underlying assets with at least one Solana token. The other 769 (535 with one Solana token, 234 with several) have not completed the checks and are candidates for future research, not ineligible. Evidence: `docs/research/catalogue-evidence-2026-12-13.json` and `.md`, produced by `scripts/catalogue-evidence.mjs`.

**Listing status (December 14, 2026).** All 59 stay on record. 46 are listed. 13 are not: 2 under research (XAUM, VNXAU), 9 that only issuer-approved wallets can hold (Securitize) and 2 dormant (Backpack COIN and PLTR). Reasons are in `src/lib/catalogue/status.ts`, evidence in `docs/research/catalogue-review-2026-12-14.json`. Under research means a question is open, not that the product is restricted. Securitize’s own site (https://stocks.securitize.io/, read December 14, 2026) carries all nine of its recorded addresses. That confirms the addresses only: the products stay restricted to wallets the issuer approves.

### 6.2 Asset and product details

Show fields when the source supports them:
- Underlying asset identity and category.
- Tokenised product name and issuer.
- Network and token address.
- Tokenised-product market price, market capitalisation, volume and available history.
- Trading venues/tickers, liquidity, bid-ask spread and available depth.
- Legal structure, holder rights, redemption terms and restrictions only when confirmed by authoritative issuer documentation.
- Data source and last-updated context.

Always distinguish the underlying asset from a tokenised product. CoinGecko's tokenised-product price is the market price of that tokenised product. It is not automatically the price of the traditional underlying share, ETF or commodity. If a traditional reference price is shown, it must come from a separate, clearly identified source and be labelled as a reference price.

Do not infer ownership, backing, redemption rights, legal claims, eligibility or regional availability from product names, tickers, market data or token metadata. Mark unavailable or unverified fields clearly.

Actions: add to Compare, add to Studio, view issuer/product information, and open the product in Trade. Opening Trade is always possible. Buying there happens only when the purchase gate allows it.

Order of an asset page (December 14, 2026):
1. Name, artwork and tokenised market price.
2. "Underlying asset vs tokenised product": two short panels, side by side at every width, so the first product stays close on a phone.
3. One line on buying, read from the release switch (`src/lib/trade/release-notice.ts`). While no listed product of the asset is released it says "Buying isn’t available in Gekko yet." It decides nothing and never says that the reader may buy. The same line is the first thing under the Trade header.
4. The tokenised products. The main button is "View trade details", because opening Trade is not buying. What you hold, who can buy and the main issuer controls are visible. Restrictions, risks and redeeming are one tap away. The token address, sources and dates are in a collapsed "Token details" section.

### 6.3 Compare

Compare products associated with the same underlying asset or a user-selected group. Relevant fields include:
- Underlying asset.
- Tokenised product and issuer.
- Network and token mint.
- Tokenised-product market price and available market data.
- Trading venues.
- Volume, liquidity, spread and depth when supplied.
- Legal structure, holder rights, redemption and restrictions when verified.
- Solana mint verification status.
- Jupiter route status and purchase-check status.

Do not invent missing fields or fill gaps with assumptions. Use clear labels such as `Not available`, `Not verified` and `Not applicable`.

Do not introduce a proprietary asset score, risk score, ranking, classification engine, Buy/Watch/Avoid label or personalised recommendation as part of the agreed scope. Comparison should present sourced facts and make differences understandable. Any future scoring or recommendation feature requires a separate product decision and a documented methodology.

Implemented Compare behaviour (December 9, 2026; completed and approved, commit c061bc1):
- One underlying asset at a time, up to four of its listed tokenised products. Each asset's picks are kept separately in this browser, so switching assets keeps them. Duplicates are prevented and the limit is explained when reached.
- Assets, products and rows come from the catalogue and live data. No asset is hard-coded in the comparison logic. An asset with no tokenised products, or only one, is explained rather than compared artificially. For an asset without live CoinGecko data, the market and venue rows collapse into one "Not available" row.
- Cell states are distinct: Not provided (the source returned nothing), Not available (cannot be shown for this product), Not checked (not reviewed by Gekko Studio), Older data (stale), Couldn’t load (the request failed), and Doesn’t match (identity check did not match). Each value shows its source: CoinGecko or Gekko research.
- Trading venues come from `/rwas/{id}/tickers`, attributed only by exact CoinGecko token ID. Each market keeps its own volume, spread and 2% depth, with no totals or ranking. No network is claimed for a market, because CoinGecko does not return one. Markets CoinGecko marks stale or anomalous are shown with labels.
- Product information links to the CoinGecko token page for the verified token ID. Updated December 14, 2026: rows for what you hold, who can buy, issuer controls and redeeming come from recorded issuer research. Purchase-check status is not shown in Compare.
- Wording and order (December 14, 2026): what you get, who can buy, issuer controls and redeeming come before market data. The token address and CoinGecko listing are last, under "Token details". Nothing is said about fetching data unless prices or venues are old, missing or incomplete.

### 6.4 Studio

Purpose: let users create and experiment with portfolio allocations before connecting a wallet or trading.

Requirements:
- Start with a blank Studio or a clearly labelled example.
- Add/remove products from Discover or Compare.
- Set a target portfolio value.
- Adjust allocation weights with sliders and direct numeric inputs.
- Update amounts, allocation visualisations and concentration views immediately.
- Show asset, issuer and category concentration where mappings support it.
- Support at least two in-session scenarios/configurations so users can compare alternatives. Persistence across devices is not required for the hackathon MVP.
- Show unallocated remainder when weights total less than 100%.
- Flag totals above 100% and prevent an invalid purchase preview.
- Show a purchase preview broken down by individual product.

Default interaction: when a user changes one allocation, proportionally redistribute the remaining allocations to preserve the 100% total. Provide a manual-edit mode for independent weights. Make the behaviour clear and never silently overwrite manual entries.

Historical performance simulations are not required for the initial MVP. If implemented, use comparable historical data, state the period and source, explain limitations, and never imply that simulated performance predicts future returns.

Studio must work without wallet connection. Local browser persistence is acceptable for MVP drafts, with its limitations disclosed. Do not add a database or authentication system without a concrete requirement and approval.

Implemented Studio behaviour (December 10, 2026; completed and approved, commit 3a91bb8):
- Studio products are the shared Studio selection that Discover and Compare add to. Each is shown with its issuer, underlying asset and Solana mint. Products can be added and removed in Studio.
- One hypothetical portfolio value in US dollars is shared by both scenarios and validated as typed. Typing it does not deposit or reserve funds.
- Shares are integer basis points and amounts integer cents, split by largest remainder, so amounts plus the unallocated remainder equal the portfolio value exactly.
- "Keep 100%" (default) redistributes the other shares in proportion; during one slider gesture the others keep their original proportions. When all other shares are 0%, the remainder is split equally. "Edit separately" changes only the edited share and caps it at what is left of 100%, so totals cannot exceed 100% through editing; a saved total above 100% is flagged, amounts are withheld and the preview is unavailable. Switching to "Keep 100%" when the total is not 100% asks before scaling.
- A new plan starts with an equal split. Products added later start at 0%, so existing shares are never overwritten. Removing a product redistributes its share in "Keep 100%" and leaves it unallocated in "Edit separately".
- Concentration by product, underlying asset, issuer and category uses only catalogue fields. Nothing is scored or ranked.
- Scenario A and Scenario B are kept separately, can hold different products, and are compared side by side with changes in percentage points. The scenario being edited is always named.
- The purchase preview lists the planned amount per product for the active scenario, labelled as a planning preview, with a link to that product in Trade. No swap or wallet request. Token quantities are not estimated.
- Drafts are stored in this browser only, with that limitation shown on the page.

### 6.5 Trade

Purpose: support an individual purchase of a verified and permitted Solana tokenised product.

Requirements:
- Explain the underlying asset, tokenised product and issuer before a transaction.
- Show documented restrictions and unknowns.
- Require wallet connection only when proceeding.
- Verify mint identity, token program and relevant Token-2022 behaviour.
- Check current token state and active scaled UI multiplier where applicable.
- Check issuer terms and user eligibility using authoritative information. A self-attestation checkbox may record that the user has read a disclosure, but it cannot establish eligibility.
- Request a live Jupiter Swap API V2 order for the selected input and output tokens.
- Display raw amounts correctly converted to user-facing token units, expected output, price impact, route and fees from the actual response.
- Explain slippage in plain language.
- Let the connected wallet sign the transaction. Never access private keys or seed phrases.
- Show truthful states: awaiting approval, submitted, confirmed, failed, rejected or expired as appropriate.
- Show the transaction signature and explorer link when available.

A live quote or order does not establish that the user is eligible or that the token can be received. Jupiter route availability is only one check. No hardcoded quote or fabricated transaction result is allowed.

A real swap is optional for the hackathon and must never be forced to satisfy a demo. Do not execute a transaction without the user's explicit approval and access to their own wallet. If issuer terms, jurisdiction, token behaviour or market quality cannot be verified, block purchase and explain why. A paper/demo preview must be clearly labelled and must not be confused with a real transaction.

Implemented Trade behaviour (December 10, 2026, commit 319a737; wording, checks and transaction check revised December 14, 2026, see §10):
- Product picker shows the listed products of each underlying asset, with no status label. Discover, Compare and the Studio preview link to a single product in Trade.
- Product identity: issuer, underlying asset (and that the token is not the asset), mint, token program, decimals and active Scaled UI multiplier, read onchain with the Clock in one `getMultipleAccounts` call. CoinGecko attribution sits beside the listing data.
- One plain message about buying that names the kind of reason, with the six checks in a collapsed section.
- Input SOL or USDC; amount validation as in §6.5; balance shown and enforced only when read from the network. Quotes use Jupiter `/order` without a taker (no transaction), refresh every 20 s while visible, and are labelled expired after 30 s (app-side limit; Jupiter documents no quote lifetime). Output and minimum use the product's decimals and active multiplier. Live route support differs by product: on December 10, 2026 Ondo AAPLon quoted for USDC only.
- G1-G6 are evaluated in `src/lib/trade/gate.ts` with the policy in `src/lib/trade/policy.ts`. Buying is switched off and G4 cannot pass, so no product can be bought. Securitize products fail G3, because only issuer-approved wallets can hold them.
- Wallet Standard connection on explicit request only; rejected, failed, no-account and wrong-network states; disconnect.
- The order/review/sign/execute/confirm flow is implemented behind the gate (server-enforced on `/api/trade/order` and `/api/trade/execute`) and unit-tested with test doubles. It has not been exercised against a real wallet or the live `/execute` endpoint, because no real swap was authorised.

### 6.6 Portfolio

Purpose: show actual holdings from a connected Solana wallet.

Requirements:
- Connect/disconnect a Solana wallet.
- Retrieve wallet balances from a supported data source and verify the displayed amounts.
- Show token, quantity, value and price movement where available.
- Map holdings to underlying assets, issuers and categories only when the mapping is supported.
- Distinguish actual wallet holdings from planned Studio allocations.
- Show unpriced, unsupported or unmapped holdings honestly.
- Do not fabricate cost basis, realised/unrealised PnL or historical performance.

CoinGecko Analyst wallet endpoints support Solana and may enrich balances with value and market information. Validate the response and token amount semantics before using it as the sole source of truth. Token-2022 Scaled UI Amount balances require special care. RPC `jsonParsed.uiAmountString` has been observed to apply the multiplier, while transaction pre/post token balance fields may not. Verify this behaviour against current official Solana/Token-2022 documentation and live responses before relying on it.

Implemented Portfolio behaviour (December 10, 2026; pending review):
- Read-only. Reuses Trade's Wallet Standard connect and disconnect, which shares the public address only. Portfolio never requests a signature, transaction, transfer or approval. Refreshing is manual.
- Source of truth for balances is Solana RPC through `SOLANA_RPC_URL` (no fallback endpoint): `getBalance` and `getTokenAccountsByOwner` per token program, each settled separately. CoinGecko wallet endpoints are not used. Amounts use raw `amount`, never `uiAmountString`.
- Held mints with a non-zero balance and the Clock are read in the same `getMultipleAccounts` call, so Token-2022 Scaled UI Amount balances use the active multiplier, exactly (bigint, no floats). A Token-2022 balance whose mint could not be read shows raw units and no display amount or value.
- Identity by exact mint only: SOL, wrapped SOL, USDC and every catalogue product by exact mint match. Unrecognised tokens show their mint and amount only, never a self-reported name or symbol, and are not valued.
- Prices: product token prices from CoinGecko only when CoinGecko's record matched the mint; SOL and USDC from `/coins/markets`. A price is live, stale (last good price up to 6 hours old, or CoinGecko not updated for 30 minutes, with its time and reason) or unavailable (with a reason). Token price is labelled as distinct from the underlying asset's price.
- Headline total only when all balances were read and every non-zero recognised holding has a live price. Otherwise "Total not available" with each reason, plus a separately labelled priced-holdings estimate that may include stale prices (marked, never presented as current).
- States: disconnected, no wallet installed, connected with no holdings ($0.00 after a complete read), RPC not configured or unavailable (no balances shown), partial balance read (named, no total), unmapped and unrecognised tokens, stale market data.
- Allocation by underlying asset, issuer and category from exact catalogue mappings only; SOL, wrapped SOL and USDC grouped as "Not an RWA product". Integer basis points summing to 100%. No scores, rankings or recommendations.
- No cost basis, PnL, returns or transaction history. The Studio plan is not compared with holdings.
- Limitations: at most 297 held mints (three `getMultipleAccounts` calls of 99 plus the Clock) are read per refresh, recognised mints first; a Token-2022 balance beyond that shows raw units only. Unrecognised tokens are summarised in one "Not valued" line, and Holdings shows the first 20 with a control to show the rest. Valued product holdings are covered by unit tests and constructed responses. On December 14, 2026 one was also read live: a public liquidity pool address holding COINx (xStocks), priced by CoinGecko. No personal wallet was read.

## 7. New-user education

Use progressive disclosure:
1. Short definitions for wallet, network, liquidity, market cap, swap and slippage.
2. Contextual explanations for issuer, legal structure, holder rights, ownership versus contractual exposure, redemption and restrictions.
3. Optional walkthroughs for wallet connection and transaction review.

Definitions open from a small "Key terms" link: beside "Explore assets" on Discover, in the page header on Compare, Trade and Portfolio, and in the footer everywhere. It opens a side panel on desktop and a bottom sheet on mobile (December 14, 2026).

Use plain language. Do not hide material restrictions in tooltips or bury them below a purchase button.

## 8. CoinGecko API and data requirements

CoinGecko data must be central to discovery, product comparison and market context. Use the Analyst access supplied for this hackathon, not a Demo key configuration.

Official Analyst configuration:
- Base URL: `https://pro-api.coingecko.com/api/v3`
- Authentication header: `x-cg-pro-api-key`
- Environment variable: `COINGECKO_API_KEY`
- Keep the key server-side only.
- Analyst access: available free for the hackathon through December 31, 2026, subject to the official access terms (verified in the official Builder Kit and, on December 14, 2026, the official access form).
- Request limits: 500 requests per minute and 500,000 requests per month. **Confirmed on December 14, 2026** for this project's own CoinGecko API key, from the live response of CoinGecko's usage endpoint (`GET /key`: `rate_limit_request_per_minute` and `monthly_call_credit`). These are the limits on that date, not permanent ones: they apply to the hackathon access, which expires on December 31, 2026, and CoinGecko may change them. Re-check `GET /key` before relying on them, and do not hardcode them in the application. The date the monthly allowance resets is not confirmed.

Relevant RWA endpoints, subject to current documentation and actual response validation:
- `/rwas/list`
- `/rwas/markets`
- `/rwas/{id}`
- `/rwas/{id}/tickers`
- `/rwas/{id}/market_chart`
- `/rwas/issuers/list`
- `/rwas/issuers/{id}`

Use `/rwas/{id}` with the documented token-related parameters when retrieving tokenised product and platform/mint information. Do not assume every record in `/rwas/list` is tokenised. Use `/rwas/markets` and the current API docs to understand the tokenised-market coverage and filters.

RWA market data is not necessarily traditional underlying asset data. Never conflate tokenised product price with underlying reference price.

CoinGecko Analyst also provides Solana wallet/onchain endpoints, including wallet balances and wallet PnL/trades. Evaluate these where useful, but do not add PnL to the product unless reliable cost basis and calculation semantics are established. A wallet endpoint returning a value does not by itself prove a token is eligible or safe to purchase.

All CoinGecko data shown in the interface must have attribution in a visible location close to where the data appears, following the official guide: https://brand.coingecko.com/resources/attribution-guide. Use only the guide's approved wording and links.

CoinGecko price and market data (choose one):
- `Data provided by CoinGecko`, linked to https://www.coingecko.com
- `Price data by CoinGecko`, linked to https://www.coingecko.com
- `Source: CoinGecko`, linked to https://www.coingecko.com
- `Powered by CoinGecko API`, linked to https://www.coingecko.com/en/api/

Onchain data from GeckoTerminal-sourced `/onchain` endpoints, including wallet and pool data (choose one):
- `On-chain data provided by GeckoTerminal`, linked to https://www.geckoterminal.com
- `Powered by GeckoTerminal`, linked to https://www.geckoterminal.com
- `Source: GeckoTerminal`, linked to https://www.geckoterminal.com
- `Powered by CoinGecko API`, linked to https://www.coingecko.com/en/api/

If a logo is used, use the official files from the CoinGecko Brand Kit, unmodified, hyperlinked to https://www.coingecko.com or https://www.coingecko.com/en/api, with the text `Data powered by` or `Price data provided by` placed next to it. An optional referral parameter (`?utm_source=<projectname>&utm_medium=referral`) may be appended to the link. Do not remove or obscure attribution, and do not imply partnership with, or endorsement or recommendation of Gekko Studio by, CoinGecko or GeckoTerminal. Re-check the live guide before implementing the attribution component.

## 9. Solana, Token-2022 and Jupiter requirements

### 9.1 Solana integration

Solana must be meaningful in the product through verified Solana token data, wallet connection/holdings and the supported purchase flow. The app must not claim Solana integration merely because it displays a Solana logo.

Network identifier used by CoinGecko onchain endpoints: `solana`. Wrapped SOL mint: `So11111111111111111111111111111111111111112`.

### 9.2 Curated mapping

Maintain a reviewed, version-controlled mapping between CoinGecko RWA product records and Solana mint addresses. Record source, verification date, network, issuer/product identity and verification status. CoinGecko's product association alone is not proof that a mint is correct or tradable.

Apple research identified four Solana mints in the available CoinGecko product data:
- xStocks AAPLx: `XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp`
- Ondo AAPLon: `123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo`
- Backpack AAPL: `AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8`
- Securitize AAPL: `3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD`

These are research candidates, not pre-approved purchase options. On-chain verification completed in the feasibility work was focused on Apple. Do not assume other asset mints have been verified.

Catalogue expansion (December 13, 2026): the curated mapping now covers 59 products across 17 underlying assets under the inclusion rule in §6.1. For each product the evidence records the issuer, CoinGecko token and issuer IDs, full Solana mint, token program, decimals, mint and freeze authorities, extensions, source and date (`docs/research/catalogue-evidence-2026-12-13.json`). Two tokens CoinGecko listed are not included: Backpack's Circle (CRCL) token, whose onchain supply is zero, and JP Gold Coin (JPGC), whose category check is unresolved because no issuer source could be read (it stays out until researched). The four Apple product records above are unchanged, including their issuer names. Products from the same issuers use the same short names, "Ondo" and "Backpack" (CoinGecko calls them "Ondo Finance" and "Backpack Securities"); every other issuer name is CoinGecko's. The category screen (check 3) results and their sources are recorded per product in the evidence file, with the sources in `docs/research/category-sources-2026-12-13.json`. A recorded mapping is not a purchase approval and does not establish issuer control, legal rights, backing or eligibility.

### 9.3 Token-2022 Scaled UI Amount

**Source confirmation required:** the official Solana Scaled UI Amount documentation could not be retrieved during the December 8 audit (HTTP 429), nor on December 10. On December 10 the multiplier selection (`unix_timestamp >= new_multiplier_effective_timestamp`) and the truncating conversions were read from the Token-2022 program source (`solana-program/token-2022`, `interface/src/extension/scaled_ui_amount/mod.rs`), and the extension fields were confirmed in live jsonParsed RPC responses for all four Apple mints. The details in this section come from earlier feasibility research and must be rechecked against current official Solana/Token-2022 documentation and live responses before implementation.

All four researched Apple mints use Token-2022 and the Scaled UI Amount extension. The active multiplier depends on the Solana Clock sysvar and `newMultiplierEffectiveTimestamp`. Read mint account and Clock at a consistent slot, ideally through `getMultipleAccounts`.

Use the active multiplier, not a stale multiplier. Keep raw token amounts as `bigint` or decimal strings. Avoid JavaScript floating-point arithmetic for token quantities. Use official Token-2022 helpers where possible and write tests for raw-to-UI and UI-to-raw conversions.

Jupiter `inAmount`, `outAmount` and `otherAmountThreshold` are raw base units. Convert them using the mint's active multiplier and decimals for display. Do not assume transaction balance metadata applies the scaled UI multiplier.

xStocks multiplier changes may occur around the effective timestamp associated with corporate actions. The reported research identified a provisional 30-minute caution window around the effective time. Treat that window as a research warning requiring current issuer/program verification, not as a universal protocol rule unless validated from current authoritative documentation.

### 9.4 Jupiter

Use the current Jupiter Swap API V2 endpoints and current documentation. Verified in Jupiter's documentation on December 8, 2026:
- Base URL: `https://api.jup.ag/swap/v2`
- `GET /swap/v2/order`
- `POST /swap/v2/execute`, which executes a signed transaction obtained from `/order`

`/order` returns an order/quote and transaction payload. The wallet signs. `/execute` submits the signed transaction and returns execution status, so the app does not need to broadcast the signed transaction through its own RPC unless the current documented flow requires it. Validate the current request/response schema, response fields and status values before implementation.

Authentication (verified in Jupiter's documentation): an API key from https://developers.jup.ag/portal is passed in the `x-api-key` header. Jupiter documents that quotes also work without a key, at a lower keyless rate limit. Gekko Studio stores the key as the server-only `JUPITER_API_KEY` and sends authenticated Jupiter requests through a minimal server route. The key must never appear in browser code, a `NEXT_PUBLIC_*` variable, logs or client bundles. The documentation reviewed did not describe a browser-safe key type or browser CORS behaviour. Do not design around either unless current Jupiter documentation explicitly describes it.

A Jupiter route, token registry status, organic score or liquidity field is a signal, not a complete purchase approval. A quote does not prove the recipient can hold the token.

### 9.5 Solana RPC

RPC is needed for mint account/extension checks, Clock sysvar, active multiplier and reliable token balance verification. Use a provider URL stored in a server-only environment variable. Do not assume a public RPC is always reliable based on one rate-limit response. Evaluate a provider and test the exact methods required before selecting it.

Transaction submission goes through Jupiter `/execute` (§9.4). RPC is still needed for onchain reads and post-transaction balance refresh.

## 10. Purchase gate

Purchase availability is a gated, evidence-based state. Keep the following checks distinct and expose the result/reason to the user.

- **G1, mint identity:** curated mapping matches the intended CoinGecko product and issuer, and the on-chain mint identity is verified.
- **G2, token behaviour:** token program and relevant extensions are inspected, including transfer hook, permanent delegate, pause/freeze/default-account state, confidential transfer and scaled UI amount behaviour where present.
- **G3, live token state:** current mint/account state and active multiplier are checked at the time of the attempted purchase. User/account-specific restrictions are not assumed away.
- **G4, issuer terms and user eligibility:** authoritative issuer terms and jurisdictional restrictions are available and the user meets them. Unknown terms fail closed. Self-attestation cannot establish eligibility.
- **G5, market price:** this order’s price per token is in line with CoinGecko’s current price for the same token. A missing or stale price leaves it unresolved. There is no liquidity requirement: Solana pool liquidity and volume are shown as context only. Any numeric thresholds remain provisional until tested and explicitly approved.
- **G6, live order quality:** a fresh Jupiter order for the selected size has plausible output, acceptable impact/slippage and a valid route. A quote with zero output, nonsensical impact or stale/failed response fails.

All applicable checks must pass before enabling a real transaction. G1-G6 are pre-transaction checks. After signing/execution, separately verify the execution response/signature and reread the wallet balance. Transaction confirmation is not a pre-purchase gate.

Implementation rules (December 14, 2026, revised the same day):
- Discovery, product information, eligibility and execution are separate. Being listed in Discover does not depend on being purchasable and does not imply it.
- A release switch and product list in `src/lib/trade/policy.ts` come first. The switch is off and the list is empty. Six passes alone never allow a purchase.
- G1 is automated when the issuer publishes the address and CoinGecko and the chain agree.
- G2 discloses the issuer's powers. It stops on harmful or unknown behaviour, on a power not described in product details, and on a recorded power that moves to another address.
- G4 is two separate answers. A person reviews issuer terms per product (valid for 90 days). The issuer or a verification provider decides eligibility per wallet, product, country and terms version, for the checks that product needs. No terms are verified and no provider is connected.
- G5 compares the order's price with CoinGecko's price for the same token. There is no liquidity minimum, and volume on other networks is not used.
- The numeric limits for G5 and G6 are proposed and need the owner's approval before any release.
- The exact transaction is decoded and simulated before it is offered and before it is sent. If that cannot be done, no order is offered.
- Orders are recorded in a shared store with an atomic one-time claim. Without the store, no order is issued.
- Messages separate product restrictions, user eligibility, temporary problems, order problems and Gekko Studio's own limits. A Gekko Studio limit is never shown as a product fault.
- Requirements, gaps and the staged plan are in `docs/purchase-readiness.md`.

Jupiter verification flags and liquidity do not approve a purchase by themselves. Unknown issuer terms or unknown user eligibility must block purchase while still allowing discovery and comparison.

Research status from December 8, 2026: for the jurisdiction evaluated in the feasibility research, the available issuer documentation did not establish that any researched Apple Solana product was eligible. That jurisdiction appeared as non-serviceable in the Backed/xStocks restricted-country material. Ondo terms require further authoritative confirmation, Backpack documentation referred to eligible users in supported regions, and Securitize eligibility remained unverified. Issuer restrictions are jurisdiction-specific: do not present any of these Apple products as purchasable for any user whose jurisdiction has not been checked against current official issuer terms. Recheck official issuer sources before any future eligibility decision.

## 11. Asset coverage and MVP depth

Broad discovery can cover a useful selection of underlying assets, while deeper Solana mint verification and purchase checks remain limited to a smaller curated set.

Research coverage found examples including Apple, NVIDIA, Tesla, SPDR S&P 500 ETF and Gold. Reported CoinGecko RWA product counts and mint availability are snapshots from the December 8 research, not permanent facts. Re-fetch current data before displaying counts or building the final curated list.

Apple was the first detailed Solana feasibility case. Do not treat the four Apple mints as purchase-approved. Do not claim equivalent verification for NVIDIA, Tesla, Gold or other assets without repeating the research.

Update (December 13, 2026): NVIDIA, Tesla, Gold and 13 more assets were researched and added under the §6.1 inclusion rule (17 assets, 59 products in the initial scope). That research covers CoinGecko identity and the onchain mint only. Issuer terms and eligibility remain unverified for every product, and purchase remains blocked. Gold tokens can represent different amounts of gold: the issuers' own pages state one troy ounce per token for PAXG, XAUt0, XAUM and DGLD, and one gram for VNXAU (recorded in the category sources file), so the app shows a price caution. Three gold tokens (PAXG, XAUM, DGLD) have the Token-2022 transfer fee extension, so a fee could apply. **Observed on December 14, 2026** (Solana mainnet, slot 481318966, epoch 1114): the fee was 0 for all three (0 basis points, maximum fee 0, no different fee scheduled), and each mint had a fee authority set, which the Token-2022 program allows to change the fee. XAUM's recorded fee authority is its own mint address; whether anyone can sign for it is not known. The fee can change after that date. Trade does not read the current fee or deduct one from quotes: it shows a note on any token with this extension, and purchase check G2 flags it for review.

## 12. Non-goals and explicit exclusions

For this hackathon MVP, do not build:
- Token issuance or asset creation.
- Custody, private-key management or seed phrase handling.
- Onchain vaults or atomic multi-asset baskets.
- Automated rebalancing or discretionary trading.
- Multi-chain execution.
- A proprietary asset score, risk score, recommendation engine or Buy/Watch/Avoid classifier.
- AI-generated investment advice.
- Cost basis or PnL unless the data and calculation are proven reliable and separately approved.
- A database, user authentication or cross-device sync without a concrete requirement.

## 13. Visual identity and interaction direction

The visual direction was selected from the reference boards and the four colour options reviewed together. On December 15, 2026, the user replaced its cherry red brand colour with forest green and its blush pink support colour with lavender. Preserve the palette below; do not restore cherry red or blush pink. `AGENTS.md` §8 lists every colour and its role.

### Selected palette direction
- Forest green `#013F32` as the dominant brand colour (changed from cherry red `#BE2243` on December 15, 2026, at the user's request). Red (`#9A1A35`) is kept only for losses, errors and failed checks.
- Lavender `#E2C2E6` as a supporting, accent and decorative colour (changed from blush pink `#F6B7C8` on December 15, 2026, at the user's request). Not for text on light surfaces.
- Butter yellow as a secondary accent and character detail.
- Warm ivory as a light background/surface colour.
- Near-black for contrast, typography and dark surfaces.

Do not replace this with generic deep-charcoal/warm-white/electric-lime, purple/violet (other than the approved lavender `#E2C2E6`), or another unapproved palette. Exact hex values should be sampled from the approved reference/brand board or proposed for review. Do not invent a final hex palette without checking the reference.

### Art direction
- Distinctive, expressive, cinematic 3D gecko mascot with a recognisable silhouette.
- The mascot should feel art-directed and characterful, not generic 3D clip art.
- Editorial compositions, oversized expressive typography, playful labels/annotations, layered elements and asymmetrical grids.
- Use cards and rounded elements selectively. Avoid a generic rounded-card dashboard or default shadcn look.
- Avoid generic gradients and glassmorphism.
- Maintain strong hierarchy, spacing, legibility and purposeful interaction.
- Use the mascot in appropriate onboarding, empty states and feedback. Do not gamify financial decisions or make purchase approval feel like a game.
- The product must work well on desktop and mobile.

The user supplied visual references and selected the third of four proposed colour directions. Do not ask the user to choose a new palette or restart the visual direction unless they explicitly request it.

## 14. Product decisions and unresolved implementation questions

These are implementation questions, not permission to change product scope:
- Confirm the best current Solana wallet connection library against current docs and browser support.
- Select and test an RPC provider for the required read methods. Helius was suggested during research but not yet confirmed as selected.
- Confirm the minimal server route for Jupiter requests (`x-api-key`, server-only `JUPITER_API_KEY`) and whether keyless or keyed rate limits are sufficient for the demo.
- Confirm accepted input asset(s) for the first live order. The screen concept includes SOL or USDC, but the initial implementation must follow verified route support rather than assume both.
- Confirm current CoinGecko Analyst response fields and endpoint access with the issued hackathon key.
- Confirm the exact legal/issuer eligibility evidence before enabling any real purchase.

Do not block discovery, comparison, Studio or the initial application scaffold on unresolved purchase execution details. Do block any claim that a product is purchasable until the relevant checks pass.
