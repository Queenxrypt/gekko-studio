# Gekko Studio

Gekko Studio is a consumer-facing marketplace and interactive portfolio planning Studio for tokenised real-world assets, built with a Solana-focused wallet and purchase experience.

> Status: Hackathon project in development for CoinGecko API x Superteam.fun Long Tail 2026. Features must only be marked complete after implementation and testing.

## Product

Gekko Studio helps users:
- Discover familiar underlying assets and the tokenised products associated with them.
- Understand issuers, product details and available market information.
- Compare different tokenised representations of the same underlying asset.
- Build and experiment with portfolio allocations in the Studio.
- Preview an individual purchase.
- Connect a Solana wallet, inspect actual holdings and acquire supported products only when all purchase checks pass.

Discover, Compare and Studio are designed to work without wallet connection. The five primary sections are Discover, Compare, Studio, Trade and Portfolio.

Gekko Studio does not issue assets, custody funds or imply that every listed token can be purchased by every user.

## Visual identity

The selected visual direction uses forest green (`#013F32`, the brand colour since December 15, 2026), lavender (`#E2C2E6`), butter yellow, warm ivory and near-black. The brand uses an expressive cinematic 3D gecko mascot and an editorial visual language with expressive typography, layered compositions and playful annotations. Avoid generic dashboard styling, purple/violet (other than the approved lavender), electric-lime palette substitutions, generic gradients and glassmorphism. See `PRODUCT_SPEC.md` for the full design rules.

## Tech stack

Screens built so far: Discover, asset detail, Compare, Studio, Trade and Portfolio.

Installed and verified (M0a scaffold):
- Next.js 16.5.1 (App Router, Turbopack) with React 19.3.1.
- TypeScript 5.9.
- Tailwind CSS 4.3.
- ESLint 10 (`eslint-config-next` 16.5.1) and Vitest 5.1.

Implemented:
- CoinGecko Analyst API, accessed server-side only (see "How Coingecko API is used").
- Solana onchain reads through a server-side RPC endpoint (`SOLANA_RPC_URL`) and Wallet Standard wallet connection (see "How Solana is used").
- Jupiter Swap API V2 live quotes, and an order, signing and execution flow behind the purchase checks (see "Trade"). Buying is switched off, so no swap has been executed.
- Source control with Git, hosted on GitHub.

Planned, not yet implemented:
- Deployment: Vercel is a proposed option, pending confirmation. It has not been approved.

No database or authentication service is planned for the initial MVP. Studio drafts may use local browser storage, with its limitations disclosed.

## Getting started

Requirements: Node.js 24 LTS (`.nvmrc`: 24.20.0; `engines`: `^24.15.0`) and npm 12 (`packageManager`: `npm@12.0.2`).

1. Clone this repository.
2. Install the exact versions in the committed lockfile: `npm ci`
3. Copy `.env.example` to `.env` (the project's local environment file, excluded from Git by `.gitignore`).
4. Add your own values to `.env`. Never paste keys into issues, chat, source files or commits.
   - `COINGECKO_API_KEY`: needed for live market data in Discover, Compare, Trade and Portfolio.
   - `SOLANA_RPC_URL`: needed for Trade's onchain checks and for Portfolio. Use any Solana mainnet RPC endpoint that supports the methods under "Solana RPC configuration".
   - `JUPITER_API_KEY`: optional. Quotes work without it at a lower rate limit.

   Without a value, the app still starts and marks what it cannot read as unavailable.
5. Start the development server: `npm run dev`, then open http://localhost:3000

On Windows, `.gitattributes` keeps source files on LF line endings, which some tests rely on. No Git setting needs changing.

Scripts:

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate Next.js route types, then `tsc --noEmit` |
| `npm test` | Unit tests (Vitest) |
| `npm run check:client-bundle` | After a build, fail if secret names, server-only API hosts/headers or secret values appear in client-reachable output |
| `npm audit` | Check dependencies, including Next.js, against published security advisories. Run before each commit or deploy. |

## Environment variables

The project uses these variable names as applicable. `.env.example` must contain placeholders only.

| Variable | Scope | Purpose |
|---|---|---|
| `COINGECKO_API_KEY` | Server only | CoinGecko hackathon Analyst API key |
| `SOLANA_RPC_URL` | Server only | HTTPS Solana mainnet RPC endpoint for Trade's onchain reads (token state, wallet balances, confirmation) and Portfolio's wallet holdings. See "Solana RPC configuration" below. No provider has been selected yet, and `.env.example` leaves it empty. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Server only | Optional. Redis database (Upstash-compatible REST) that records issued purchase orders. `KV_REST_API_URL` and `KV_REST_API_TOKEN` also work. None is set up yet. Without it, purchase orders are refused; everything else works. |
| `JUPITER_API_KEY` | Server only, optional | Jupiter API key from the [Jupiter developer portal](https://developers.jup.ag/portal), sent as the `x-api-key` header from a server route. Jupiter documents keyless quotes at a lower rate limit. |

Never use `COINGECKO_DEMO_API_KEY`. Never put CoinGecko, RPC or Jupiter keys in `NEXT_PUBLIC_*` variables or browser code. Do not commit `.env` or real credentials. `.gitignore` excludes `.env` and all `.env.*` files except `.env.example`.

### Solana RPC configuration

`SOLANA_RPC_URL` must be an `https://` URL for a Solana mainnet RPC endpoint. It is read only on the server, when a request needs it, and is never sent to the browser. The app has no built-in fallback endpoint. If the provider's URL contains an API key, treat the whole URL as a secret.

The endpoint must support these JSON-RPC methods:

| Method | Used for |
|---|---|
| `getMultipleAccounts` (`jsonParsed`, `confirmed`) | The product mint and the Solana Clock sysvar in one call: token program, decimals, authorities, Token-2022 extensions and the active Scaled UI Amount multiplier (purchase checks G1-G3). Portfolio reads the wallet's held mints the same way, up to 99 mints plus the Clock per call |
| `getBalance` | The connected wallet's SOL balance (Trade and Portfolio) |
| `getTokenAccountsByOwner` (`jsonParsed`) | The wallet's USDC and product balances, and whether its product token account exists or is frozen (G3). Portfolio reads all of the wallet's token accounts, once per token program |
| `simulateTransaction`, `getMultipleAccounts` (`base64`) | The transaction check: a read-only test run of an order before it is offered and before it is sent. Not reached while buying is switched off |
| `getSignatureStatuses` | The independent confirmation check after a swap is submitted |

When it is missing, empty or not `https://`, the app treats it as not configured:
- Quotes, Discover, Compare and Studio still work.
- Trade shows "Solana network access is not configured on this server" in place of token state and wallet balances.
- G1, G2 and G3 cannot be confirmed, so nothing could be bought.
- Amounts are not checked against a wallet balance, and an order cannot be requested.
- Portfolio shows the same message and no balances, because an unread balance is not a zero balance.

When the provider cannot be reached, times out, rate-limits (HTTP 429) or returns an error or malformed data, Trade shows a matching plain-language message, and the checks that depend on it stay unconfirmed.

Setting `SOLANA_RPC_URL` enables live token state, Trade wallet balances and Portfolio holdings. It does not make any product purchasable, because the other checks still apply (see "Trade").

## Studio

Studio is a planning workspace. It runs entirely in the browser from the curated catalogue, the products the user added and the numbers they type. It calls no API, needs no wallet and does not buy, hold or track anything.

- **Products:** the products added with "Add to Studio" in Discover or Compare, or from Studio's own list. Each shows its issuer, the underlying asset it tracks and its Solana mint.
- **Portfolio value:** a hypothetical amount in US dollars, validated as typed (empty, zero, negative, malformed, more than 2 decimal places and above $1,000,000,000 are rejected with a reason).
- **Allocations:** a slider and a percentage field per product. "Keep 100%" (the default) moves the other shares in proportion when one changes; "Edit separately" changes only the edited share, caps it at what is left of 100% and shows the rest as unallocated. Switching back to "Keep 100%" when the total is not 100% asks before scaling. A new plan starts with an equal split; products added later start at 0%.
- **Concentration:** an interactive breakdown of the active scenario by product, underlying asset, issuer or category, using only catalogue fields.
- **Scenarios:** Scenario A and Scenario B, each with its own products and shares, compared side by side by product, asset, issuer or category. The change column is B minus A in percentage points.
- **Purchase preview:** the planned dollar amount for each product, labelled as a planning preview. Each product has a "View trade details" link to that single product; there is no buy button or wallet request, and token quantities are not estimated.
- **Exact maths:** shares are integer basis points and amounts integer cents (`BigInt`), split by largest remainder, so product amounts plus the unallocated part always equal the portfolio value to the cent (`src/lib/studio/`).
- **Storage:** saved in this browser's `localStorage` only. Not synced across devices, and lost if site data is cleared.

## Trade

### What Trade shows

Trade shows one product at a time. Discover, Compare and the Studio purchase preview each link to a single product here.

- **Product:** the issuer, the underlying asset it tracks, what the token gives you, who can buy it and what the issuer can do. The mint address and token settings are in a collapsed "Token details" section.
- **One message about buying.** It says what kind of reason applies:
  - the product itself, such as "Only issuer-approved wallets can hold this product.";
  - your eligibility, such as "The issuer doesn't offer this product in your region.";
  - something temporary, such as "No price is available right now. Try again shortly.";
  - this one order, such as a price that has expired;
  - Gekko Studio's own limit: "Buying isn't available in Gekko yet."
- **Amount and live quote:**
  - You pay with USDC or SOL.
  - Amounts are validated as typed: empty, zero, negative, malformed, too many decimals, too large, or above a wallet balance read from the network.
  - Quotes come from Jupiter `GET /swap/v2/order` **without a wallet address**, so they never contain a transaction.
  - Raw amounts are converted exactly with `BigInt`, and product amounts apply the active multiplier. Price impact, fees, route and router come from Jupiter's response.
  - Quotes refresh every 20 seconds while the page is visible and expire after 30 seconds, or earlier if the market maker says so. When Jupiter refuses a pair, its reason is shown.
- **Wallet:** Wallet Standard, implemented directly with no wallet-adapter dependency. The app connects only when you press the button, and only your public address is shared. Balances (SOL, USDC and the product) are read through the server.

### Buying is switched off

**Nobody can buy through Gekko Studio today, and no swap has been executed.** The release switch in `src/lib/trade/policy.ts` is off and its product list is empty. While it is off, the server refuses every order and execute request before it contacts Jupiter or Solana. What has to happen first is in [`docs/purchase-readiness.md`](./docs/purchase-readiness.md).

A quote shows that Jupiter can route a swap of this size right now. It does not show that you may hold the product, that the issuer allows the purchase, or that a swap will succeed.

### The six purchase checks (G1-G6)

Trade lists them under "What we check before a purchase", each marked Passed, Not passed or Not confirmed, with the reason. A purchase needs all six to pass **and** the product to be on the release list.

| Check | What it checks | What stops it |
|---|---|---|
| **G1 Right token** | The issuer publishes the address, CoinGecko lists the same one, and it exists on Solana. | Any disagreement, anything that cannot be read, or a product outside the confirmed catalogue. |
| **G2 What the issuer can do** | Every power over the token is understood and shown to the buyer. Having a power is not a reason to refuse. | Tokens that cannot be moved, unknown extensions, an active transfer hook, a new power, or a recorded power that moved to another address. |
| **G3 Token and wallet status** | The token was read in the last 60 seconds and is not paused, and your token account can be used. | A pause, a frozen account, wallets that need issuer approval, or a multiplier change within 30 minutes. |
| **G4 Issuer terms and who can buy** | A person has verified the issuer's terms, and a provider has confirmed the checks that product needs. | Not confirmed for every product today: no terms are verified and no provider is connected. A tick box, a location or a quote never establishes eligibility. |
| **G5 Market price** | This order's price per token is close to CoinGecko's price for the same token. | No current price, or more than 5% away. More than 2% worse is a warning. Solana pool figures are context, with no minimum. |
| **G6 This order** | The order is fresh and exact, and price impact, slippage, fees and total cost are within limits. | Anything missing, expired, mismatched or over a limit. |

The numeric limits are proposed and not yet approved.

### The transaction check

Before an order is offered, and again before it is sent, the server reads the exact transaction (`src/lib/trade/verifier.server.ts`). It refuses unknown instructions, then runs the transaction through Solana's read-only `simulateTransaction` and compares the wallet before and after. The buyer must receive at least the minimum in their own account, pay no more than agreed, lose nothing else and give nobody new control. If the check cannot run, no order is offered.

On December 14, 2026 it accepted nine unsigned live orders for eight products and refused all nine when the expected wallet was changed. Nothing was signed or sent.

### From order to confirmation

The full flow is built but switched off. It has been tested with unit tests and a test-only mock wallet, never with a real wallet or a live swap.

1. **Fresh order.** After all checks pass, you request an order for your wallet. The server re-reads the token state and your wallet, re-runs G1-G4 and returns 403 if any does not pass. It then asks Jupiter for an order with your address as the taker, and returns the transaction only if G5, G6 and the transaction check pass on that exact order. The order is recorded in a store shared by every server instance (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`). Without that store, orders are refused. There is no in-memory fallback.
2. **Review.** Every line is shown before anything is signed:
   - you pay, you receive about, and you receive at least;
   - price impact, the Jupiter fee and Solana network fees;
   - the route, the product mint and your wallet address;
   - the issuer's powers and any cost warnings, taken from the server's checks of this exact order, with a box you must tick before approving (it records that you read them, not that you are eligible);
   - a warning that Solana transactions cannot be reversed, and a countdown.

   Changing the amount, the input token or the product discards the order.
3. **Approval-time validation.** Pressing "Approve and sign in wallet" re-checks, at that moment, before any signing request:
   - the order has not expired;
   - the product, input token and amount are still the ones the order was made for;
   - all six checks still pass, on that exact order.

   Then, just before the wallet is asked, the order's input token, output token and amount are compared with your request again. If anything differs, nothing is signed.
4. **Wallet approval.** Your wallet shows its own signing request. Gekko Studio waits ("Waiting for your wallet") and never signs for you. If you decline, nothing is sent.
5. **Execution.** The signed transaction goes to the server's `/api/trade/execute`. The server accepts only an order it issued, for the same product, within 30 seconds of issuing it. The signed transaction must be byte for byte the one it issued, with a valid signature by your wallet. If a wallet changes the transaction, nothing is sent. The server re-runs all six checks and the transaction check, takes a one-time claim in the shared store, then submits through Jupiter `POST /swap/v2/execute`. An order can be submitted once, across all server instances.
6. **Independent confirmation.** Jupiter's success report is not treated as final. Gekko Studio checks the signature itself with `getSignatureStatuses`, every 2 seconds for up to about 30 seconds. It shows "Confirmed on Solana" only when the network reports the transaction confirmed or finalised. The signature and a Solana Explorer link are shown when available.

The interface distinguishes every outcome:
- waiting for your wallet;
- declined in your wallet;
- submitted;
- confirming;
- confirmed;
- order expired;
- swap failed, with Jupiter's reason, or because the transaction landed but failed onchain;
- result not known yet.

A timeout or dropped connection after sending is reported as "result not known yet", never as success or failure.

### Your funds and keys

Gekko Studio does not hold user funds, tokens or private keys, and never asks for a seed phrase. Swaps go from your own wallet, which signs each transaction after you approve it there. Swaps are individual, one product at a time, and a confirmed Solana transaction cannot be reversed.

### Server routes

Trade uses `/api/trade/quote`, `/api/trade/wallet`, `/api/trade/order`, `/api/trade/execute` and `/api/trade/signature`. Portfolio uses `/api/portfolio`. The browser never calls Jupiter or a Solana RPC endpoint directly, and the Jupiter key and RPC URL stay on the server.

## Portfolio

Portfolio is a read-only view of what a connected Solana wallet holds right now. The wallet shares its public address only. Portfolio never asks it to sign, send or approve anything, and it does not move funds.

### What it reads

- **Balances** come from the Solana network through `/api/portfolio` (server, `SOLANA_RPC_URL`): the SOL balance (`getBalance`) and every token account, read once for the original Token program and once for Token-2022 (`getTokenAccountsByOwner`). Raw amounts are summed per mint with `BigInt`.
- **Mint state** for every held mint with a non-zero balance is read with `getMultipleAccounts`, together with the Solana Clock in the same call. Token-2022 Scaled UI Amount balances use the multiplier active at that Clock, with the same exact helpers as Trade. Recognised mints are read first. A very large wallet has at most 297 mints read per refresh.
- **Prices** come from CoinGecko on the server: each recognised product's token price from the same cached data as Discover, and SOL and USDC from `/coins/markets`. Wrapped SOL uses the SOL price.

### What it recognises

Holdings are identified by exact mint only. A token's own name or symbol is never used.
- SOL, wrapped SOL and USDC, by their known mints. They are shown as "Not an RWA product".
- Every catalogue product, by exact mint match. A product is priced only when CoinGecko's record for that mint matched.
- Every other token is an "Unrecognised token", shown by its mint address and amount only, and never valued. The first 20 are listed, with a button to show the rest. Empty token accounts for unrecognised tokens are counted, not listed.

### Amounts, values and the total

- Amounts are exact decimals. A Token-2022 balance whose mint could not be read shows its raw onchain units and "Display amount unavailable", because a multiplier cannot be ruled out.
- Each value is the exact amount times CoinGecko's token price, rounded to the cent once. A product's price is CoinGecko's price for that token, not the underlying company's share price.
- A price is live when the latest CoinGecko read succeeded and CoinGecko updated it within 30 minutes of the fetch. If a refresh fails, the last good price (up to 6 hours old) is shown marked as stale, with its time and the reason. Otherwise the holding has no price, with the reason.
- **Total value** is shown only when the SOL balance and both token programs were read and every non-zero recognised holding has a live price. Unrecognised tokens are not included, and the page says so.
- Otherwise the page shows **Total not available** with each reason, and, when anything is priced, a separately labelled **Priced holdings only (estimate)**. The estimate may include stale prices, marked with their time and never presented as current. Holdings without a price are left out, not counted as zero.
- If part of the wallet could not be read, the page names what is missing and shows no total. Nothing unread is shown as zero. If nothing could be read, no balances are shown.

### Allocation

Shares by underlying asset, issuer or category, over the figure shown (the total, or else the priced-holdings estimate). Groups come only from exact catalogue mint mappings. SOL, wrapped SOL and USDC share a "Not an RWA product" group. Shares are integer basis points that sum to exactly 100%. Nothing is scored, ranked or recommended.

### What Portfolio does not show

No cost basis, profit or loss, returns or transaction history. The 24-hour change is labelled as market movement of the price, not your profit or loss. The Studio plan is kept separately in the browser and is not compared with holdings. Refreshing is manual.

## How Coingecko API is used

CoinGecko is the live data source for tokenised products in Discover, Compare, Trade and Portfolio. All 17 underlying assets in the catalogue (13 stocks, 3 ETFs and gold) and their Solana products are connected to it. 46 products are listed. 13 more stay on record but are not listed: 2 still being researched, 9 that only issuer-approved wallets can hold and 2 dormant (`src/lib/catalogue/status.ts`). The list is curated from recorded research (`docs/research/`), and each live load checks it against CoinGecko. When live data cannot be loaded, pages show the last good result marked stale, or the curated data with the reason.

Hackathon Analyst configuration:
- Base URL: `https://pro-api.coingecko.com/api/v3`
- Header: `x-cg-pro-api-key`
- Environment variable: `COINGECKO_API_KEY` (server only; see `.env.example`)

Endpoints the application calls:

| Endpoint | Used for |
|---|---|
| `GET /rwas/markets?vs_currency=usd&ids=…` | Discover: the "Tokenised market price" and 24h change of every underlying asset, in one request. This is CoinGecko's indicative price across the tracked tokenised products and networks for the asset (Gekko does not average or add token prices), not the share or metal price. |
| `GET /rwas/{id}?tokens=true` (e.g. `/rwas/apple`) | The underlying asset's tokenised products, each with its CoinGecko token ID, issuer and contract address on each network |
| `GET /coins/markets?vs_currency=usd&ids=…&precision=full` | Market data for each matched product. CoinGecko documents that an RWA token ID is also a coin ID. Portfolio also requests `ids=solana,usd-coin` to value SOL, wrapped SOL and USDC holdings. |
| `GET /rwas/{id}/tickers?depth=true&dex_pair_format=symbol&order=volume_desc&page=N` | Compare only: trading venues for each matched product, with per-market 24h volume, bid-ask spread and 2% order book depth |
| `GET /onchain/networks/solana/tokens/{mint}/pools` | Trade only: up to 20 Solana pools for the product’s mint, used to show pool liquidity and 24h volume as context in the market price check (G5). They never pass or fail the check. This is GeckoTerminal data, credited as "On-chain data provided by GeckoTerminal". |

`/rwas/list?asset_type=stock` was used once during development to find Apple's RWA ID (`apple`). It is not called at runtime. Other RWA endpoints (`/rwas/{id}/market_chart`, `/rwas/issuers/*`) are not used yet.

How the data is used:
- **Product identity check.** Each curated product records a Solana mint, a CoinGecko token ID and a CoinGecko issuer ID. On each live load, the app finds the CoinGecko token whose `solana` address equals the curated mint exactly (case-sensitive), then requires the recorded token ID and issuer ID. A mismatch, duplicate or missing token is shown as unresolved, and its market data is hidden. Names and tickers are never used to match.
- **Market fields shown** for matched products: price in USD, 24h price change, market cap, 24h volume and CoinGecko's last-updated time. Market cap and volume cover every network CoinGecko tracks for the token, and are labelled that way. A field CoinGecko does not return is shown as not provided, never as zero. `market_cap_rank` is not shown, because Gekko Studio does not rank products.
- **Trading venues (Compare).** A ticker is attributed to a product only when the product's identity matched (above) and the ticker's `coin_id` equals the product's CoinGecko token ID exactly. Each market is listed with its own 24h volume, bid-ask spread and the USD needed to move the price 2% up or down, in CoinGecko's volume order. Nothing is totalled, averaged or ranked. CoinGecko returns no network for a market, and returns DEX addresses uppercased (losing base58 case), so no market is labelled as a Solana market. Markets CoinGecko marks as stale or anomalous are listed with an "Old price" or "Flagged by CoinGecko" label, not removed. Tickers are read up to 5 pages of 100, with a 15-second timeout for this slower endpoint.
- **Product information (Compare).** Each matched product links to its CoinGecko token page, built from the verified token ID. This is CoinGecko's page, not issuer documentation. Who can buy, issuer controls and redeeming come from Gekko Studio's own reading of issuer documents, marked "Gekko research".
- **Not the underlying price.** A tokenised product's price is labelled as that token's price, not Apple's share price. The underlying asset's reference price is not shown.
- **Not purchase eligibility.** A CoinGecko listing or match is not treated as onchain verification, issuer approval or user eligibility.

Server-side handling (`src/lib/coingecko/`, `src/lib/catalogue/`):
- Requests are made only on the server (`import "server-only"`). The key is never sent to the browser, logged or included in error messages. `npm run check:client-bundle` scans the client build for it.
- Responses are validated at runtime before use. Each request has a 10-second timeout (15 seconds for tickers). Authentication, plan, rate-limit (429), server, timeout, network and malformed-response failures are each handled and reported without the key.
- Caching uses Next.js `"use cache"` (`src/lib/coingecko/cache-policy.ts`). Successful responses are reused for 5 minutes. In production there is no background refresh: after 5 minutes the entry is dropped, and the next visit that needs it waits for a new request. Pages always show when the data was fetched. Failures are cached for about 15 seconds to avoid retrying on every request (longer after a `Retry-After`, see below). The default cache is in memory and local to one server instance: instances do not share entries, so each can make its own request for the same data, and entries are lost on a restart or new deployment. On serverless hosting entries may not persist between requests. The cache therefore reduces requests but does not cap them across instances, and it is not relied on for correctness.
- Rate limits: after a 429 with a `Retry-After` header (seconds or HTTP date), the CoinGecko client sends no request to any endpoint until the full time has passed, with no upper limit, failing at once with "rate-limited" instead (`RateLimitPause` in `src/lib/coingecko/client.ts`). The failed result is also cached for that time. The pause is held in server memory, so it covers one server process: a separate serverless instance that never received the 429 does not know about it. A deployment-wide pause would need shared storage.
- If a refresh fails, the last successful result (kept in memory, up to 6 hours) is shown marked as stale, with the time and reason. With no previous result, pages fall back to curated research data and say why. A price is also marked stale if CoinGecko's last update was more than 30 minutes before the fetch.

CoinGecko data is attributed next to where it appears, with "Source: CoinGecko" linked to https://www.coingecko.com, following the [CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide). Attribution does not imply partnership or endorsement.

## How Solana is used

Gekko Studio currently lists only Solana tokenised products. What is implemented today:
- **Onchain token reads** (server, `SOLANA_RPC_URL`): `getMultipleAccounts([mint, Clock sysvar], jsonParsed)` reads the token program, decimals, authorities and Token-2022 extensions at one slot, and selects the active Scaled UI Amount multiplier (`newMultiplier` when the Clock's `unixTimestamp >= newMultiplierEffectiveTimestamp`, as in the Token-2022 program source). Raw amounts are converted as `trunc(raw × multiplier) / 10^decimals` with exact decimal arithmetic.
- **Wallet connection and balances:** Wallet Standard connection; SOL (`getBalance`), USDC and product balances (`getTokenAccountsByOwner`, raw amounts) and the user's product token account state.
- **Portfolio holdings:** every token account the connected wallet holds, under both token programs, with each held mint and the Clock read in one `getMultipleAccounts` call so Token-2022 Scaled UI Amount balances use the active multiplier. Read-only (see "Portfolio").
- **Jupiter Swap API V2:** live quotes from `/order`; the gated order, signing and `/execute` flow described under Trade.
- **Independent confirmation:** after a swap is submitted, `getSignatureStatuses` confirms the signature on Solana before the app reports it as confirmed.
- **Configuration:** all onchain reads need `SOLANA_RPC_URL` (see "Solana RPC configuration"). Without it, these reads are unavailable.
- **Curated Solana mint mapping** (`src/lib/catalogue/catalogue.ts`): each product records its Solana mint address from research. The full mint is shown with a copy button and a Solana Explorer link.
- **Mint cross-check against CoinGecko:** each curated mint is compared exactly with the `solana` contract address CoinGecko returns for that product (see above). CoinGecko's onchain network identifier is `solana`.
- **Solana-only comparison:** Compare lists only products recorded with a Solana mint, and shows each full mint side by side. Trading venues and market figures are CoinGecko's cross-network data and are labelled that way.

The CoinGecko mint match is a cross-check, not onchain verification. Product details and Compare say only that CoinGecko lists the same address; Trade adds the onchain reads.

Not yet implemented: any executed swap (buying is switched off). No RPC provider has been selected; testing used Solana's public mainnet endpoint for read-only methods. The application never handles private keys or seed phrases.

A Jupiter route or quote will not be treated as proof that a user is eligible or that a token can be received. Unknown issuer terms or eligibility block purchase.

## How Gekko Studio differs from the Builder Kit recipes

The CoinGecko Long Tail Builder Kit includes example recipes, including a tokenised-stocks analytics recipe and a consumer wallet interface. Gekko Studio is not a reskin of either. What sets it apart:
- **Studio:** an interactive portfolio-planning workspace with target value, adjustable allocations, concentration views, scenario comparison and a per-product purchase preview.
- **Purchase gate:** six distinct, evidence-based checks plus a check of the exact transaction. Anything unknown or failed stops a purchase, and a live quote is never treated as approval.
- **Token-2022 Scaled UI Amount handling:** the active multiplier is read onchain, and raw amounts are converted to display amounts with exact, tested arithmetic.

Gekko Studio has no issuer leaderboard, ranking or score. It compares sourced facts.

## Data integrity and purchase safety

The application distinguishes:
- Underlying real-world asset.
- Tokenised product and issuer.
- CoinGecko listing/data availability.
- Solana mint identity and verification.
- Current Jupiter route availability.
- Issuer restrictions and user eligibility.
- Planned Studio allocation versus actual wallet holding.

Unavailable information is labelled. The app does not invent legal rights, eligibility, prices, liquidity, quotes, cost basis, PnL or transaction outcomes. It does not provide proprietary scores or recommendations.

## Project documents

- [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md): product requirements, visual identity and data/purchase rules.
- [`AGENTS.md`](./AGENTS.md): Claude Code working instructions.
- [`BUILD_PLAN.md`](./BUILD_PLAN.md): milestones and acceptance criteria.
- Official Builder Kit `KIT.md`: [`hackathon-kits/long-tail-builder-kit/site/KIT.md`](https://github.com/cg-growth/content/blob/main/hackathon-kits/long-tail-builder-kit/site/KIT.md) (not stored in this repository).

## Screenshots

Add 2-4 real screenshots or GIFs of the implemented application before submission. Do not use mockups as evidence of working features.

<!-- Add screenshots here after implementation, for example: ![Discover](./docs/screenshots/discover.png) -->

## Demo

- Live application: `TODO: add public deployment URL`
- Demo video, maximum 3 minutes: `TODO: add publicly viewable video URL`
- Public repository: `https://github.com/Queenxrypt/gekko-studio`

Replace placeholders before submission. Test all links in a signed-out/incognito browser.

## Hackathon submission checklist

- [ ] Working deployed app or repository fallback.
- [ ] Public GitHub repository.
- [ ] Public demo video, no longer than 3 minutes.
- [ ] README setup instructions tested from a fresh clone.
- [ ] `.env.example` contains placeholders only.
- [ ] Exact sections `How Coingecko API is used` and `How Solana is used` are present (spelling as in the official Builder Kit).
- [ ] 2-4 real screenshots/GIFs.
- [ ] CoinGecko attribution wherever data is shown.
- [ ] No secrets in repository or Git history.
- [ ] No fabricated data or transaction claims.
- [ ] Build-in-public posts tag `@coingecko_api` and `@superteam`.

## Disclaimer

Gekko Studio is a hackathon project and provides product information for research and demonstration. Tokenised assets may involve issuer, market, liquidity, legal, regulatory, transfer and jurisdictional risks. Product terms and eligibility vary by issuer and location. Users must review authoritative issuer documentation before making decisions. The application must not represent an unverified product as eligible or purchasable.
