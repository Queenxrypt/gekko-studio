# Gekko Studio build plan

**Hackathon:** CoinGecko API x Superteam.fun Long Tail 2026\
**Target track:** Consumer Apps\
**Build window:** December 1-15, 2026\
**Working date at this plan revision:** December 8, 2026\
**Analyst access form deadline:** December 12, 2026, 23:59 UTC / December 13, 00:59 WAT. From earlier research. **Source confirmation required:** not found in the Builder Kit or the readable part of the live event page during the December 8 audit. Submit the form before this date regardless.\
**Submission deadline:** December 15, 2026, 23:59 UTC / December 16, 00:59 WAT (verified in the Builder Kit)\
**Winners announced:** December 22, 2026

These header dates are the single source for deadlines in this plan.

This is a controlled implementation plan. It does not authorise Claude to implement all milestones at once. Every milestone requires inspection, a plan, user approval, implementation, testing and verification.

## 1. Build strategy

Build the product's full core journey while validating the highest-risk integrations early:

1. Verify repository/environment and hackathon Analyst access.
2. Complete a technical risk spike: CoinGecko RWA data, candidate mapping, Token-2022 checks and a live Jupiter order for a real candidate.
3. Build the typed CoinGecko data layer and curated product-to-mint mapping.
4. Build Discover and product details.
5. Build Compare.
6. Build the interactive Studio and scenario comparison.
7. Build Solana wallet connection, wallet-balance retrieval, the purchase gate and the Jupiter Trade flow (Milestone 6). Enable real execution only if all checks pass and the user explicitly approves.
8. Build the Portfolio holdings view on top of the wallet connection and balance retrieval from Milestone 6 (Milestone 7).
9. Stabilise, document, record the demo and submit (Milestone 8).

Wallet-balance retrieval belongs to Milestone 6 because the Trade flow needs it for Token-2022 amount verification and the post-transaction balance refresh. Milestone 7 reuses it for the Portfolio display.

Do not spend days polishing the trade screen before confirming data and quote behaviour. Do not let uncertainty about one purchase candidate block the non-transactional product experience.

## 2. Milestone 0: repository and environment foundation

Tasks:
- Inspect repository status, files, branch, remote and current commit. Do not assume the repository is empty without checking.
- Confirm Node.js, npm and Git versions.
- Read the official Builder Kit `KIT.md` at `hackathon-kits/long-tail-builder-kit/site/KIT.md` in https://github.com/cg-growth/content (it is not stored in this repository), and current docs.
- Check whether required CoinGecko/Solana skills and MCP servers are already installed.
- Confirm the user has submitted the Analyst access form and received the key. Do not request the key in chat.
- Scaffold Next.js + TypeScript + Tailwind after plan approval. Verify versions and package compatibility.
- Keep the existing `.gitignore` and `.env.example` (created during the documentation pass), extending them only if the scaffold needs it. Add lint/typecheck/test/build scripts and minimal server configuration.
- Set up server-only CoinGecko client using `COINGECKO_API_KEY`.
- Create the application shell and design tokens reflecting the selected palette and editorial visual direction.

Acceptance:
- Local app starts and production build succeeds.
- `.env.example` contains placeholders only.
- No secrets appear in source, client bundle, logs or Git history.
- App shell reflects the approved visual direction rather than default shadcn styling.

## 3. Milestone 1: technical risk spike

Complete before building a detailed Trade UI.

### CoinGecko
- Use Analyst base URL `https://pro-api.coingecko.com/api/v3` and header `x-cg-pro-api-key`.
- Confirm the actual key works server-side.
- Test required RWA list/markets/product/issuer/ticker/history endpoints using current docs and real responses.
- Record response shapes, pagination, rate limits, timestamps and missing-field behaviour.
- Confirm which endpoint/parameters provide product token/mint mappings.

### Candidate and onchain verification
- Select a small candidate set from current CoinGecko RWA data.
- Verify product-to-mint identity from authoritative sources.
- Inspect Solana mint account, token program, extensions and relevant account state.
- For Token-2022 Scaled UI Amount, verify active multiplier calculation with the Clock sysvar at a consistent slot. Test conversions using official helpers and exact arithmetic.
- Do not infer that every asset mentioned in prior research has been verified. Apple was the initial detailed case.

### Jupiter
- Test current Jupiter Swap API V2 order flow for at least one candidate.
- Record actual response, route, output, price impact, fees, raw amounts and failure cases.
- Send Jupiter requests through a minimal server route. Authenticate with the `x-api-key` header using the server-only `JUPITER_API_KEY`. Record whether the keyless or keyed rate limit suits the demo.
- A live order is not purchase approval. Record token/issuer eligibility separately.

Acceptance:
- Analyst API works server-side.
- At least one real candidate has an evidence-backed product-to-mint mapping, or the blocker is documented.
- Token-2022 display arithmetic is tested where relevant.
- At least one Jupiter order response is recorded accurately, or a clear diagnostic report explains why none works.
- Purchase restrictions and unknowns are explicit.

Decision gate:
- If one candidate fails, diagnose and test another. Do not build around an unverified token.
- If no candidate passes issuer terms and user eligibility, keep Trade read-only/blocked and demonstrate discovery, comparison, Studio, live quote and real Solana wallet/onchain integration. Never fake a purchase.

## 4. Milestone 2: CoinGecko data layer and mapping

Tasks:
- Implement a typed server-side CoinGecko client.
- Add only routes required by the actual screens.
- Validate and normalise provider responses into application-owned types.
- Handle pagination, rate limits, stale data, provider errors and empty results.
- Build a curated, version-controlled product-to-mint mapping with source, verification date and status.
- Keep traditional underlying reference prices separate from tokenised-product market prices.
- Add attribution metadata to data objects/components so the UI can display it near the relevant data.

Acceptance:
- UI uses typed application models rather than raw provider responses everywhere.
- API key remains server-side.
- Missing data stays missing.
- Mappings expose provenance and verification status.
- CoinGecko attribution is visible wherever its data appears.

## 5. Milestone 3: Discover and product details

Tasks:
- Build five-section navigation: Discover, Compare, Studio, Trade, Portfolio.
- Build asset search and category browsing.
- Group products by underlying asset when supported.
- Build product/asset details with issuer, network, token, market data, venues and documented terms.
- Add contextual education and source/update labels.
- Add actions to Compare and Studio.
- Show distinct statuses for CoinGecko listing, token identification, mint verification, Jupiter route and purchase gate.

Acceptance:
- User can find a familiar asset such as Apple and inspect its associated products.
- User can tell the underlying asset from the tokenised product.
- Missing/unverified fields are clear.
- No wallet required.

## 6. Milestone 4: Compare

Tasks:
- Add/remove products from comparison.
- Compare issuer, product, network, mint, market data, venues, liquidity, spread, depth and verified terms.
- Show route and purchase status without implying approval.
- Add products to Studio.
- Use responsive desktop and mobile layouts.

Acceptance:
- At least two products can be compared side by side.
- No fabricated data or invented score/ranking.
- Unknown fields are visible.

Status (December 9, 2026): completed (reviewed and approved; committed in c061bc1). Compare is per underlying asset, up to four products, with live CoinGecko identity, market data and trading venues (`/rwas/{id}/tickers`) for Apple, and curated data for other assets. Venue liquidity and spread are shown per market. Verified issuer terms, onchain mint status and Jupiter route status are not available yet and are shown as "Not checked". See `PRODUCT_SPEC.md` §6.3.

## 7. Milestone 5: Studio

Tasks:
- Build a blank state and optional clearly labelled example.
- Add/remove products from Discover/Compare.
- Add target portfolio value.
- Implement allocation sliders and numeric inputs.
- Default to proportional redistribution of remaining allocations when one weight changes.
- Provide manual editing mode.
- Handle below 100%, exactly 100% and above 100% states.
- Show amount per product, asset/issuer/category concentration and interactive chart.
- Support comparing at least two in-session scenarios. Cross-device persistence is not required.
- Build a purchase preview with individual product amounts. No atomic basket or bulk execution.

Acceptance:
- Allocation maths is unit-tested.
- Values reconcile with target portfolio value.
- Manual edits are predictable and not silently overwritten.
- Studio works without wallet connection.
- Preview clearly separates planned allocation from an actual holding or transaction.

Status (December 10, 2026): completed (reviewed and approved; committed in 3a91bb8). Studio has a validated hypothetical value, proportional and manual allocation modes, below/exactly/above 100% handling, concentration by product, asset, issuer and category, two scenarios compared side by side, and a per-product purchase preview with purchase blocked. Allocation maths uses integer basis points and cents and is unit-tested. Drafts are stored in this browser only. See `PRODUCT_SPEC.md` §6.4.

## 8. Milestone 6: wallet, purchase gate and Trade

Tasks:
- Select wallet library based on current official docs and compatibility.
- Connect/disconnect a Solana wallet and display wallet identity safely.
- Retrieve wallet balances and verify Token-2022 scaled amounts.
- Implement G1-G6 purchase checks from `PRODUCT_SPEC.md` §10 with clear evidence and failure reasons, including G4 issuer terms and jurisdiction. Unknown eligibility blocks purchase.
- Request a fresh Jupiter Swap API V2 order for the selected individual product.
- Display raw amounts correctly converted to UI units.
- Let the wallet sign only after explicit user action.
- Execute through the documented Jupiter flow and handle all transaction states.
- Refresh wallet holdings after confirmed execution.

Acceptance:
- Wallet connection works and does not ask for seed phrases.
- Actual balances are shown accurately or marked unavailable.
- Purchase gate fails closed when any required check is unknown or failed.
- Live order is real and current.
- Real swap is attempted only with a product that passes all checks, a consenting user and their own funds.
- If no candidate passes, blocked purchase state is clearly demonstrated. Do not fake success.

Status (December 10, 2026): completed (reviewed and approved December 10, 2026; committed in 319a737). Trade shows product identity with onchain token state, live Jupiter quotes for USDC or SOL with exact Scaled UI conversion, G1-G6 with reasons, Wallet Standard connection and balances, and a server-gated order/review/sign/execute/confirm flow. No catalogue product passes the checks (G4 cannot pass; no thresholds or mapping reviews are approved), so the blocked state is what is demonstrated, and no swap was executed. The execution path is unit-tested with test doubles only. `SOLANA_RPC_URL` must be set for token checks and balances; no RPC provider is selected yet (testing used Solana's public mainnet endpoint for read-only calls). See `PRODUCT_SPEC.md` §6.5.

## 9. Milestone 7: Portfolio

Status (December 10, 2026): implemented, pending review. Portfolio reads the connected wallet (read-only) through `SOLANA_RPC_URL`: SOL and every token account under both token programs, with held mints and the Clock read together for exact Token-2022 Scaled UI amounts. Holdings are identified by exact mint only (SOL, wrapped SOL, USDC and the four Apple products); other tokens are shown by mint, unvalued. Prices are CoinGecko (product tokens, SOL, USDC) marked live, stale or unavailable. A headline total appears only after a complete read with live prices for every recognised holding; otherwise a labelled priced-holdings estimate is shown. Allocation by asset, issuer and category from exact mappings. No cost basis, PnL or history. Tested with real captured RPC responses, an empty random address, the public System Program address and constructed UI-state responses; no personal wallet was read. See `PRODUCT_SPEC.md` §6.6.

Tasks:
- Display actual wallet holdings and values.
- Show asset/issuer/category allocations only when mapping supports them.
- Distinguish holdings from Studio plans.
- Handle unpriced, unsupported and unmapped tokens.
- Avoid cost basis/PnL unless a reliable source and calculation are established and approved.

Acceptance:
- Portfolio is sourced from actual wallet data.
- No fabricated cost basis, PnL or returns.
- Empty and partial-data states work.

## 9a. Discover and asset detail improvements (December 13, 2026)

Stage 1, catalogue expansion: implemented, reviewed and approved (December 14, 2026). The catalogue covers 17 underlying assets and 59 Solana products under the inclusion rule in `PRODUCT_SPEC.md` §6.1 (one qualifying product is enough). Evidence is committed under `docs/research/` and checked by tests. The four Apple product IDs and mappings are unchanged. Every product has an "unverified" issuer-terms record and stays blocked by G1-G6. Trade picks an underlying asset first; quotes for tokens with the transfer fee extension carry a note. Stage 1 correction (approved December 13): Apple issuer names restored ("Ondo", "Backpack", used for every product from those issuers); a per-product category screen with recorded sources (`docs/research/category-sources-2026-12-13.json`); CoinGecko successes cached for 5 minutes. Second correction: after a 429 with `Retry-After`, the client sends no CoinGecko request until the full wait has passed (no upper limit); each gold product passes check 3 only on its own issuer source, and JP Gold Coin is left out as unresolved. Later stages (shared check model, onchain token check on the asset page, Discover layout, asset detail redesign, tooltips, mascot art brief) each need separate approval.

## 10. Milestone 8: stabilisation and submission

Tasks:
- Feature freeze before final day.
- Test desktop, mobile, wallet-disconnected and wallet-connected states.
- Test loading, empty, error, stale, pending, rejected and success states.
- Verify CoinGecko and GeckoTerminal attribution and external links.
- Inspect repository history and deployed bundles for secrets.
- Complete README and `.env.example`.
- Add 2-4 real screenshots/GIFs.
- Record public demo video of no more than 3 minutes.
- Verify public GitHub repository and deployed demo from an incognito session/device.
- Complete the correct Consumer Apps track submission.
- Submit before deadline and save confirmation.

Acceptance:
- Every item in the §15 requirements checklist is satisfied.
- No secrets or fabricated results.
- Submission confirmation is saved.

## 11. Priority and scope

### P0: core hackathon product
- Analyst API integration and RWA data.
- Discover and product details.
- Product/issuer Compare.
- Interactive Studio with allocation editing and at least two in-session scenarios.
- Curated Solana mint verification for selected candidates.
- Solana wallet connection and actual wallet holdings.
- Live Jupiter order for a candidate where technically available.
- Evidence-based purchase gate and truthful blocked/available states.
- Responsive, distinctive UI.
- CoinGecko attribution and complete submission materials.

### P1: only after P0 is stable
- More underlying assets and categories.
- Deeper issuer profiles.
- Historical simulations where data supports them.
- Advanced concentration views.
- Cross-session scenario persistence.
- PnL only if data/calculation reliability is proven and explicitly approved.

### Explicitly out of scope
- Proprietary scoring/ranking/recommendation engine.
- Buy/Watch/Avoid classification.
- Token issuance, custody, vaults, atomic baskets.
- Automated rebalancing.
- Multi-chain trading.
- AI investment advice.
- Authentication/database/cross-device sync without a concrete approved need.

## 12. Working rhythm

For every task:
1. Agree on one outcome.
2. Claude inspects the relevant files and current implementation.
3. Claude proposes a bounded plan and files to change.
4. User reviews and approves.
5. Claude implements only that slice.
6. Claude runs relevant tests.
7. User and assistant verify the actual behaviour.
8. Record what works, failed and remains open.
9. Commit only after explicit approval.

No broad refactors, no automatic milestone progression, no claiming success without evidence.

## 13. Demo narrative

Target three-minute story:
1. Introduce the problem: tokenised exposure to one familiar asset is fragmented across issuers and venues.
2. Search Apple in Discover and show multiple tokenised representations.
3. Open details and explain the difference between underlying asset and tokenised product.
4. Compare issuer/product differences and liquidity/market data.
5. Add selected products to Studio, adjust allocations and compare scenarios.
6. Show a purchase preview for an individual product.
7. Connect a Solana wallet and show real holdings or onchain verification.
8. Show a live Jupiter order and purchase-gate result. If purchase is blocked by issuer terms or eligibility, explain the evidence honestly.
9. Close with CoinGecko data driving discovery/comparison and Solana providing real onchain/wallet functionality.

Show the product early. Do not spend most of the video on architecture. Do not stage a fake transaction.

## 14. Risk register

| Risk | Response |
|---|---|
| Analyst key not obtained before deadline | Submit access form immediately; do not expose key in chat or repository |
| CoinGecko endpoint/response differs from assumptions | Check current docs and actual Analyst responses; normalise defensively |
| RWA product has no verified Solana mint | Keep it discoverable/comparable; mark unsupported for Solana trade |
| Token-2022 scaled amounts are wrong | Official helpers, Clock sysvar, bigint arithmetic and unit tests |
| Jupiter route exists but token cannot be received | Separate route check from token/issuer/user eligibility; fail closed |
| Regional issuer restrictions | Verify official issuer terms; unknown means purchase blocked |
| RPC provider limits | Test exact read methods and choose a provider only after measurement |
| Jupiter key exposed in the browser | Server-only `JUPITER_API_KEY` sent as `x-api-key` from a minimal server route; never a `NEXT_PUBLIC_*` variable |
| Jupiter rate limits during demo | Measure keyless vs keyed limits early; always request a fresh order, never reuse a stale one |
| Project resembles a Builder Kit recipe | Lead with Studio, purchase gate and Token-2022 handling (§16); no issuer leaderboard or ranking |
| CoinGecko rate limit/provider outage | Server cache, bounded retries, clear stale/error states |
| UI becomes generic | Follow selected brand board and review actual screens against it |
| Scope creep | Protect P0 and feature freeze before deadline |
| Generated code regressions | Small diffs, tests, visual inspection and user approval |

## 15. Official hackathon requirements checklist

- CoinGecko API is a core part of the working app.
- Solana is meaningfully used.
- Project is built during the hackathon and is not a reskinned Builder Kit recipe.
- Public GitHub repository. (Source confirmation required for the exact "public" wording on the live page.)
- Live app/demo link, or repository if no UI. (Source confirmation required for the repository fallback wording.)
- Publicly viewable demo video, maximum 3 minutes. (Builder Kit: "under 3 minutes and viewable by anyone with the link.")
- README setup instructions.
- `.env.example` with placeholders and no real secrets.
- README sections titled exactly `How Coingecko API is used` and `How Solana is used`. This is the official kit's spelling (`site/KIT.md`, verified Dec 8, 2026). The kit writes "Coingecko" in the title, so keep it verbatim there and use the brand spelling "CoinGecko" elsewhere.
- 2-4 screenshots/GIFs.
- CoinGecko attribution wherever data appears, and GeckoTerminal attribution for onchain data (`PRODUCT_SPEC.md` §8).
- Build-in-public X posts tagging `@coingecko_api` and `@superteam`.
- Analyst access form and submission submitted by the deadlines in this plan's header.

## 16. Differentiation from the Builder Kit recipes

The Builder Kit says reskinned recipes will not be considered for prizes. Two recipes touch similar ground:
- **`rwa-analytics` (Analytics track, "Tokenized stocks on Solana"):** tokenisation share from category market caps, every issuer of one stock via `/rwas/{id}`, an issuer leaderboard and Solana pools per token.
- **`consumer-wallet` (Consumer Apps track, "Wallet interface").**

Gekko Studio is a different product, and the demo and README must make that clear:
- **Studio:** an interactive allocation workspace with a target portfolio value, sliders and numeric inputs, proportional redistribution with a manual mode, concentration views, in-session scenario comparison and a per-product purchase preview. None of the kit's recipe descriptions includes allocation planning.
- **Purchase gate (G1-G6):** an evidence-based, fail-closed check covering mint identity, token behaviour, live token state, issuer terms and user eligibility, market quality and live order quality. Each result has a visible reason. A Jupiter order never counts as approval.
- **Token-2022 Scaled UI Amount handling:** the active multiplier is read at a consistent slot with the Clock sysvar, raw amounts use exact bigint/decimal arithmetic, and tested conversions are applied to Jupiter raw amounts and wallet balances.
- **Consumer journey:** Discover → Compare → Studio → Trade → Portfolio, built for people new to crypto, with underlying asset, tokenised product, issuer and mint kept distinct.

Gekko Studio does not include an issuer leaderboard, ranking or score. Compare presents sourced facts side by side. Do not copy recipe code or layouts.
