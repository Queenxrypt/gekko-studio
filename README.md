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

The selected visual direction uses cherry red/coral, pale pink/blush, butter yellow, warm ivory and near-black. The brand uses an expressive cinematic 3D gecko mascot and an editorial visual language with expressive typography, layered compositions and playful annotations. Avoid generic dashboard styling, purple/violet, electric-lime palette substitutions, generic gradients and glassmorphism. See `PRODUCT_SPEC.md` for the full design rules.

## Tech stack

Screens built so far: Discover, asset detail, Compare and Studio. Trade and Portfolio are placeholders.

Installed and verified (M0a scaffold):
- Next.js 16.5.1 (App Router, Turbopack) with React 19.3.1.
- TypeScript 5.9.
- Tailwind CSS 4.3.
- ESLint 10 (`eslint-config-next` 16.5.1) and Vitest 5.1.

Implemented:
- CoinGecko Analyst API, accessed server-side only (see "How Coingecko API is used").

Planned, not yet implemented:
- Solana wallet connection and onchain reads.
- Jupiter Swap API V2 for live order/quote and supported execution.
- GitHub source control.
- Deployment: Vercel is a proposed option, pending confirmation. It has not been approved.

No database or authentication service is planned for the initial MVP. Studio drafts may use local browser storage, with its limitations disclosed.

## Getting started

Requirements: Node.js 24 LTS (`.nvmrc`: 24.20.0; `engines`: `^24.15.0`) and npm 12 (`packageManager`: `npm@12.0.2`).

1. Clone this repository.
2. Install dependencies from the committed lockfile: `npm install`
3. Copy `.env.example` to `.env` (the project's local environment file, excluded from Git by `.gitignore`).
4. Add your own provider keys locally. Never paste keys into issues, chat, source files or commits.
5. Start the development server: `npm run dev`, then open http://localhost:3000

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
| `SOLANA_RPC_URL` | Server only | RPC endpoint for onchain reads |
| `JUPITER_API_KEY` | Server only, optional | Jupiter API key from the [Jupiter developer portal](https://developers.jup.ag/portal), sent as the `x-api-key` header from a server route. Jupiter documents keyless quotes at a lower rate limit. |

Never use `COINGECKO_DEMO_API_KEY`. Never put CoinGecko, RPC or Jupiter keys in `NEXT_PUBLIC_*` variables or browser code. Do not commit `.env` or real credentials. `.gitignore` excludes `.env` and all `.env.*` files except `.env.example`.

## Studio

Studio is a planning workspace. It runs entirely in the browser from the curated catalogue, the products the user added and the numbers they type. It calls no API, needs no wallet and does not buy, hold or track anything.

- **Products:** the products added with "Add to Studio" in Discover or Compare, or from Studio's own list. Each shows its issuer, the underlying asset it tracks and its Solana mint.
- **Portfolio value:** a hypothetical amount in US dollars, validated as typed (empty, zero, negative, malformed, more than 2 decimal places and above $1,000,000,000 are rejected with a reason).
- **Allocations:** a slider and a percentage field per product. "Keep 100%" (the default) moves the other shares in proportion when one changes; "Edit separately" changes only the edited share, caps it at what is left of 100% and shows the rest as unallocated. Switching back to "Keep 100%" when the total is not 100% asks before scaling. A new plan starts with an equal split; products added later start at 0%.
- **Concentration:** an interactive breakdown of the active scenario by product, underlying asset, issuer or category, using only catalogue fields.
- **Scenarios:** Scenario A and Scenario B, each with its own products and shares, compared side by side by product, asset, issuer or category. The change column is B minus A in percentage points.
- **Purchase preview:** the planned dollar amount for each product, labelled as a planning preview. Every product shows "Purchase blocked · checks not run"; there is no buy button, wallet request or Trade link, and token quantities are not estimated.
- **Exact maths:** shares are integer basis points and amounts integer cents (`BigInt`), split by largest remainder, so product amounts plus the unallocated part always equal the portfolio value to the cent (`src/lib/studio/`).
- **Storage:** saved in this browser's `localStorage` only. Not synced across devices, and lost if site data is cleared.

## How Coingecko API is used

CoinGecko is the live data source for tokenised products in Discover and Compare. Today this covers Apple (AAPL) and its four Solana products: xStocks AAPLx, Ondo AAPLon, Backpack AAPL and Securitize AAPL. NVIDIA, Tesla and Gold are shown from curated research data and are not yet connected to live CoinGecko data.

Hackathon Analyst configuration:
- Base URL: `https://pro-api.coingecko.com/api/v3`
- Header: `x-cg-pro-api-key`
- Environment variable: `COINGECKO_API_KEY` (server only; see `.env.example`)

Endpoints the application calls:

| Endpoint | Used for |
|---|---|
| `GET /rwas/{id}?tokens=true` (e.g. `/rwas/apple`) | The underlying asset's tokenised products, each with its CoinGecko token ID, issuer and contract address on each network |
| `GET /coins/markets?vs_currency=usd&ids=…&precision=full` | Market data for each matched product. CoinGecko documents that an RWA token ID is also a coin ID. |
| `GET /rwas/{id}/tickers?depth=true&dex_pair_format=symbol&order=volume_desc&page=N` | Compare only: trading venues for each matched product, with per-market 24h volume, bid-ask spread and 2% order book depth |

`/rwas/list?asset_type=stock` was used once during development to find Apple's RWA ID (`apple`). It is not called at runtime. Other RWA endpoints (`/rwas/markets`, `/rwas/{id}/market_chart`, `/rwas/issuers/*`) are not used yet.

How the data is used:
- **Product identity check.** Each curated product records a Solana mint, a CoinGecko token ID and a CoinGecko issuer ID. On each live load, the app finds the CoinGecko token whose `solana` address equals the curated mint exactly (case-sensitive), then requires the recorded token ID and issuer ID. A mismatch, duplicate or missing token is shown as unresolved, and its market data is hidden. Names and tickers are never used to match.
- **Market fields shown** for matched products: price in USD, 24h price change, market cap, 24h volume and CoinGecko's last-updated time. Market cap and volume cover every network CoinGecko tracks for the token, and are labelled that way. A field CoinGecko does not return is shown as not provided, never as zero. `market_cap_rank` is not shown, because Gekko Studio does not rank products.
- **Trading venues (Compare).** A ticker is attributed to a product only when the product's identity matched (above) and the ticker's `coin_id` equals the product's CoinGecko token ID exactly. Each market is listed with its own 24h volume, bid-ask spread and the USD needed to move the price 2% up or down, in CoinGecko's volume order. Nothing is totalled, averaged or ranked. CoinGecko returns no network for a market, and returns DEX addresses uppercased (losing base58 case), so no market is labelled as a Solana market. Markets CoinGecko marks as stale or anomalous are listed with a "Stale" or "Flagged by CoinGecko" label, not removed. Tickers are read up to 5 pages of 100, with a 15-second timeout for this slower endpoint.
- **Product information (Compare).** Each matched product links to its CoinGecko token page, built from the verified token ID. This is CoinGecko's page, not issuer documentation. Issuer documents, restrictions and eligibility are shown as "Not checked".
- **Not the underlying price.** A tokenised product's price is labelled as that token's price, not Apple's share price. The underlying asset's reference price is not shown.
- **Not purchase eligibility.** A CoinGecko listing or match is not treated as onchain verification, issuer approval or user eligibility. Purchase checks stay blocked.

Server-side handling (`src/lib/coingecko/`, `src/lib/catalogue/`):
- Requests are made only on the server (`import "server-only"`). The key is never sent to the browser, logged or included in error messages. `npm run check:client-bundle` scans the client build for it.
- Responses are validated at runtime before use. Each request has a 10-second timeout (15 seconds for tickers). Authentication, plan, rate-limit (429), server, timeout, network and malformed-response failures are each handled and reported without the key.
- Caching uses Next.js `"use cache"`. Successful responses are reused for 60 seconds and refreshed in the background. Failures are cached for about 15–60 seconds to avoid retrying on every request.
- If a refresh fails, the last successful result (kept in memory, up to 6 hours) is shown marked as stale, with the time and reason. With no previous result, pages fall back to curated research data and say why. A price is also marked stale if CoinGecko's last update was more than 30 minutes before the fetch.

CoinGecko data is attributed next to where it appears, with "Source: CoinGecko" linked to https://www.coingecko.com, following the [CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide). Attribution does not imply partnership or endorsement.

## How Solana is used

Gekko Studio currently lists only Solana tokenised products. What is implemented today:
- **Curated Solana mint mapping** (`src/lib/catalogue/catalogue.ts`): each product records its Solana mint address from research. The full mint is shown with a copy button and a Solana Explorer link.
- **Mint cross-check against CoinGecko:** each curated mint is compared exactly with the `solana` contract address CoinGecko returns for that product (see above). CoinGecko's onchain network identifier is `solana`.
- **Solana-only comparison:** Compare lists only products recorded with a Solana mint, and shows each full mint side by side. Trading venues and market figures are CoinGecko's cross-network data and are labelled that way.

The app labels this a CoinGecko cross-check, not onchain verification. It does not yet read the Solana chain.

Planned, not yet implemented:
- Onchain mint verification: token program, Token-2022 extensions and current state. Some Apple mints use Token-2022 Scaled UI Amount, which requires reading the active multiplier and exact raw-to-display conversion.
- Solana wallet connection and wallet holdings.
- Live order quotes and supported swaps through Jupiter Swap API V2 (`https://api.jup.ag/swap/v2`, `/order` and `/execute`), with authenticated requests sent from a server route using the `x-api-key` header. The wallet signs transactions. The application never handles private keys or seed phrases.

A Jupiter route or quote will not be treated as proof that a user is eligible or that a token can be received. Unknown issuer terms or eligibility block purchase.

## How Gekko Studio differs from the Builder Kit recipes

The CoinGecko Long Tail Builder Kit includes example recipes, including a tokenised-stocks analytics recipe and a consumer wallet interface. Gekko Studio is not a reskin of either. What sets it apart:
- **Studio:** an interactive portfolio-planning workspace with target value, adjustable allocations, concentration views, scenario comparison and a per-product purchase preview.
- **Purchase gate:** six distinct, evidence-based checks (mint identity, token behaviour, live token state, issuer terms and user eligibility, market quality, live order quality). Any check that is unknown or fails blocks purchase, and a live quote is never treated as approval.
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
