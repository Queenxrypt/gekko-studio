# AGENTS.md

These are persistent instructions for Claude Code working in the Gekko Studio repository. Read this file, `PRODUCT_SPEC.md`, `BUILD_PLAN.md`, and the official Long Tail Builder Kit `KIT.md` before making changes.

The official `KIT.md` is not stored in this repository. It lives in the Builder Kit repository at `hackathon-kits/long-tail-builder-kit/site/KIT.md`: https://github.com/cg-growth/content/blob/main/hackathon-kits/long-tail-builder-kit/site/KIT.md (raw: https://raw.githubusercontent.com/cg-growth/content/main/hackathon-kits/long-tail-builder-kit/site/KIT.md). There is no `KIT.md` at the kit folder root. Read the current official copy. Do not replace it with a stale local summary.

## 1. Project identity and source of truth

Project/product name: **Gekko Studio**. Repository/package naming should use `gekko-studio`. The local Windows folder may be named `Gecko Studio`; do not rename the user's folder without permission.

Gekko Studio is a consumer-facing tokenised RWA marketplace and interactive investment Studio on Solana. Its five sections are Discover, Compare, Studio, Trade and Portfolio. The product specification is the source of truth for product behaviour and visual direction. The build plan is the source of truth for implementation order and acceptance criteria.

Do not reopen settled product, naming, navigation or visual decisions without a concrete conflict or an explicit request from the user.

## 2. Non-negotiable working protocol

Follow this exact cycle:

`Inspect → Plan → Review → Implement → Test → Verify → Report`

Before every implementation task:
1. Inspect repository status, relevant files, package scripts and current behaviour.
2. State what you inspected and what you found.
3. Propose the smallest implementation plan.
4. List the files likely to change.
5. State the tests/verification you will run.
6. Wait for the user's approval before editing.

After implementation:
1. List files changed.
2. Explain the behaviour implemented.
3. List exact commands run and their actual results.
4. Identify anything not tested or still uncertain.
5. Do not proceed to another feature until the user reviews and approves.

Never claim code, UI, API behaviour, deployment or a transaction works unless you have actually tested it. Do not fabricate test results, API responses, screenshots, wallet balances, quotes or transaction signatures.

## 3. Product scope protection

- Preserve the product defined in `PRODUCT_SPEC.md`.
- Do not add features because they seem impressive or easy to generate.
- Do not remove a useful agreed feature solely because a competitor already offers it.
- Do not add a scoring engine, asset ranking, risk score, classification, Buy/Watch/Avoid label, personalised recommendation or AI investment advice. None is in the agreed product scope.
- Compare sourced facts and show transparent availability states. Do not turn factual checks into an invented score.
- Studio allocations are planning tools, not an onchain basket. Purchases are individual swaps, one product at a time.
- No token issuance, custody, seed phrase handling, vaults, automated rebalancing or multi-chain execution.
- No database/authentication/cross-device sync without a specific requirement and explicit approval.

## 4. Product truth and data integrity

- CoinGecko data must be core to discovery, issuer/product information and market comparison.
- Solana must be meaningfully integrated through verified onchain data, wallet holdings/connection and the supported purchase flow.
- Distinguish underlying asset, tokenised product, issuer, network, token mint, Jupiter route and purchase eligibility.
- CoinGecko tokenised-product price is not automatically the traditional underlying asset's reference price.
- Never infer legal rights, ownership, backing, redemption, restrictions or eligibility from a name, ticker, token metadata or market data.
- Never infer that a product is purchasable from CoinGecko listing, mint existence, Jupiter registry status or a quote.
- Unknown issuer terms or user eligibility fail closed for purchase, while discovery/comparison remain available.
- A self-attestation checkbox records acknowledgement only. It does not establish legal eligibility.
- Never fabricate market prices, liquidity, quotes, balances, cost basis, PnL, historical returns or transaction outcomes.
- Mark unavailable, stale, unverified and unsupported information clearly.
- Any Gekko-computed result must not be presented as a CoinGecko field. No computed score or recommendation is in scope.

## 5. CoinGecko Analyst API setup

Use the hackathon's free Analyst access, not the Demo API configuration.

- Base URL: `https://pro-api.coingecko.com/api/v3`
- Header: `x-cg-pro-api-key: <key>`
- Environment variable: `COINGECKO_API_KEY`
- The key is server-side only. Never expose it in browser code, `NEXT_PUBLIC_*`, logs, screenshots, commits or client bundles.
- Use server routes/proxy for CoinGecko requests.
- Hackathon Analyst access is free through Dec 31, 2026 (verified in the official Builder Kit). Reported call/RPM limits and their verification status are in `PRODUCT_SPEC.md` §8. Do not hardcode limits as runtime assumptions. Handle 429 and provider errors.
- Do not use `COINGECKO_DEMO_API_KEY`, Demo base URLs or Demo headers in this project.
- Validate endpoint access and response shapes using the actual issued Analyst key and current docs.
- CoinGecko data is licensed under the applicable terms. Do not resell, redistribute raw datasets or share the key.
- Attribute data in a visible location close to where it appears, following https://brand.coingecko.com/resources/attribution-guide. Do not remove or obscure attribution, modify logos, or imply partnership or endorsement. Use only the guide's approved wording (full list in `PRODUCT_SPEC.md` §8):
  - CoinGecko price/market data, e.g. `Data provided by CoinGecko` linked to https://www.coingecko.com, or `Powered by CoinGecko API` linked to https://www.coingecko.com/en/api/.
  - Onchain data (GeckoTerminal-sourced `/onchain` endpoints), e.g. `On-chain data provided by GeckoTerminal` linked to https://www.geckoterminal.com.

Relevant RWA endpoints include `/rwas/list`, `/rwas/markets`, `/rwas/{id}`, `/rwas/{id}/tickers`, `/rwas/{id}/market_chart`, `/rwas/issuers/list` and `/rwas/issuers/{id}`. Confirm current endpoint requirements and response schemas before use. Use Analyst wallet/onchain endpoints only where they materially support the product and validate token amount semantics.

## 6. Required Claude Code skills and MCP setup

### 6.1 Official Builder Kit setup (CoinGecko)

These three commands appear verbatim in the official Builder Kit (`README.md` and `site/KIT.md`):

```bash
# CoinGecko Agent Skill
npx skills add coingecko/skills -g -y

# CoinGecko live data MCP (URL also documented in CoinGecko's MCP server docs)
claude mcp add --transport http coingecko https://mcp.pro-api.coingecko.com/mcp

# CoinGecko documentation MCP (URL from the Builder Kit; not yet confirmed in CoinGecko's own docs)
claude mcp add --transport http coingecko-docs https://docs.coingecko.com/mcp
```

### 6.2 Additional Solana setup (not part of the Builder Kit)

The Builder Kit does not include Solana skill or MCP setup commands. These are project additions.

```bash
# Solana developer skill (command from the solana-foundation/solana-dev-skill README)
npx skills add solana-foundation/solana-dev-skill

# Solana docs MCP. UNVERIFIED URL: not confirmed in official Solana documentation
# during the December 8 audit. Confirm from solana.com/docs before adding.
claude mcp add --transport http solana-mcp https://mcp.solana.com/mcp
```

These commands are setup instructions, not permission to execute them automatically. First inspect whether each skill/MCP is already installed and ask before changing the user's environment. Use current CoinGecko and Solana documentation through these tools when researching APIs. Do not rely only on remembered endpoint behaviour.

Official references:
- Hackathon: https://superteam.fun/earn/hackathon/long-tail
- Builder Kit: https://github.com/cg-growth/content/tree/main/hackathon-kits/long-tail-builder-kit
- Builder Kit guide: https://faint-thicket-5vqq.here.now/
- CoinGecko docs: https://docs.coingecko.com
- CoinGecko attribution: https://brand.coingecko.com/resources/attribution-guide
- Analyst access form: https://tally.so/r/4arjxO
- Solana docs: https://solana.com/docs
- Jupiter docs: https://developers.jup.ag/docs

## 7. Solana, Token-2022 and Jupiter safety

- CoinGecko onchain network identifier: `solana`.
- Wrapped SOL mint: `So11111111111111111111111111111111111111112`.
- Use a curated and evidence-backed mapping from CoinGecko RWA products to Solana mints.
- Verify mint address, token program, extensions and current state.
- Some researched Apple mints use Token-2022 Scaled UI Amount. Read the active multiplier with the Clock sysvar and use official helpers where possible. Keep raw amounts as bigint/decimal strings, not JS floats.
- Jupiter order amounts are raw base units. Convert for display using the active multiplier and decimals.
- Do not assume transaction pre/post token balance metadata applies the scaled UI multiplier.
- Use Jupiter Swap API V2 and current docs. Verified in Jupiter docs on Dec 8, 2026: base URL `https://api.jup.ag/swap/v2`, `GET /order` and `POST /execute` (`/execute` submits a signed transaction obtained from `/order`). Validate current request/response schemas and status fields before use.
- Jupiter authentication: pass the API key in the `x-api-key` header. Keys come from https://developers.jup.ag/portal. Jupiter documents that quotes work without a key at a lower keyless rate limit. Store the key as `JUPITER_API_KEY`, server-side only, and send authenticated Jupiter requests through a minimal server route. Never put a Jupiter key in browser code or a `NEXT_PUBLIC_*` variable. Do not rely on any browser-safe key type unless current Jupiter documentation explicitly describes one.
- Solana RPC provider choice is not final. Helius was suggested but not approved. Evaluate exact required methods and rate limits before selecting. Keep RPC URL/key server-side.
- A quote does not prove the user can receive a token. Do not execute a transaction unless all purchase checks pass and the user explicitly approves.
- The purchase gate is defined as checks G1-G6 in `PRODUCT_SPEC.md` §10: G1 mint identity, G2 token behaviour, G3 live token state, G4 issuer terms and user eligibility, G5 market quality, G6 live order quality. Implement them as distinct checks with visible reasons. Unknown or failed results block purchase. A Jupiter order satisfies none of G1-G4 on its own.
- Never ask for or process seed phrases or private keys.

## 8. Visual identity rules

Use the approved palette. On December 15, 2026, the user changed the brand colour from cherry red (`#BE2243`) to forest green, and the support colour from blush pink (`#F6B7C8`) to lavender. Cherry red and blush pink are retired: do not restore either one or reintroduce it as an accent.

| Role | Colour | Token |
|---|---|---|
| Dominant brand colour | Forest green `#013F32` | `brand` |
| Hover on brand and near-black controls | Hover green `#025C49` | `brand-hover` |
| Support, accents and artwork (including on near-black) | Lavender `#E2C2E6` | `lavender` |
| Secondary accent and gecko detail | Butter yellow `#FFEDA8` | `butter` |
| Surfaces and background | Warm ivory `#FFF8EF` | `ivory` |
| Contrast, typography and dark surfaces | Near-black `#211D1D` | `ink` |
| Card surfaces | Warm stone `#FDF6ED` | `stone` |
| Losses, errors and failed checks only | Danger red `#9A1A35` | `danger` |
| Positive price movement | Gain green `#1E7A3C` | `gain` |

- Red means only "loss", "error" or "failed". Never use it for branding or decoration.
- Gain green is for positive price movement only. Keep the ▲/▼ arrows so price direction never depends on colour alone.
- Forest green and near-black are both very dark (about 1.4:1). On near-black surfaces, use lavender (or butter) for artwork and accents instead of forest green, and never put forest green and near-black next to each other in charts.
- Lavender is an accent and decorative colour. It reads well on near-black (10.4:1) and on forest green (7.5:1), but it is only about 1.5:1 on ivory, so never use it for text on light surfaces. On light surfaces, use it only as a fill behind ink text.
- Interactive states: `src/app/globals.css` redefines Tailwind's `hover:` variant so hover also works on touchscreen laptops that report `(hover: none)`, and sets the pointer cursor, the disabled cursor and a quiet pressed state (a dim, no movement). Keep these rules. Brand text links darken to hover green and thicken their underline on hover; brand-coloured toggles underline on hover.
- The tokens live in `src/app/globals.css`. Use the token classes, not hard-coded hex values, except in static files such as `src/app/icon.svg`.

Do not substitute generic charcoal + warm white + electric lime. Do not use purple or violet, except the approved lavender `#E2C2E6`. Do not invent new hex values: propose any new value for user review first.

Art direction:
- Expressive, distinctive, cinematic 3D gecko mascot, not generic 3D clip art.
- Editorial layouts, expressive/oversized typography, playful labels and annotations, layered compositions and asymmetrical grids.
- Avoid generic rounded-card dashboards, default shadcn appearance, generic gradients and glassmorphism.
- Use cards selectively and purposefully.
- Keep financial decisions clear and serious. The mascot must not gamify trading or risk.
- Build responsive desktop and mobile experiences with strong accessibility and readable hierarchy.

Do not ask the user to reselect the palette or restart the visual direction.

## 9. Engineering standards

- Planned stack: Next.js, TypeScript and Tailwind CSS. shadcn/ui is optional and must not dictate the visual style.
- Confirm versions and compatibility at scaffold time. Do not blindly install latest packages without checking current docs and peer dependencies.
- Keep CoinGecko and RPC secrets on the server.
- Separate API/data access, domain logic and presentational UI.
- Use typed normalised application models, not raw provider responses throughout the UI.
- Validate external responses and user input at boundaries.
- Handle loading, empty, stale, error, pending and success states.
- Do not add production mock data. Isolate and label fixtures used for tests or visual development.
- Avoid `any` unless justified and documented.
- Use precise decimal/bigint handling for token quantities and money where applicable.
- Add tests for token mapping, Token-2022 scaled conversions, allocation maths and purchase-gate logic.
- Do not add dependencies without explaining why.
- Run lint, typecheck, relevant tests and production build. Report exact results.

## 10. Git and file discipline

- Never commit or push unless the user explicitly asks.
- Never force-push or rewrite history.
- Do not overwrite user work or make sweeping unrelated edits.
- Before any commit, summarise the diff and propose a commit message.
- The project's local environment file is `.env` (copied from `.env.example`). `.gitignore` excludes `.env` and every `.env.*` variant except `.env.example`. Keep all secrets out of Git. `.env.example` contains names and placeholders only.
- Do not rename the local folder without permission.

## 11. Hackathon compliance and submission

Live event listings take precedence over stale Builder Kit text where they conflict. The live event page states five tracks and 25 winners (verified Dec 8, 2026), while the Builder Kit describes four (Consumer Apps; AI Agents; Trading & Financial Markets; Analytics, Data & Media). Do not copy the stale four-track count. Earlier research identified the fifth track as Seeker Mobile Apps. **Source confirmation required:** the track names on the live page are rendered by JavaScript and could not be read during the December 8 audit.

The product aligns most naturally with the Consumer Apps track because it is a user-facing RWA discovery, comparison and investment-planning experience designed for people new to crypto. Treat Consumer Apps as the target track unless the user explicitly changes it. Do not submit the same project to multiple tracks.

Rules/checklist:
- CoinGecko API must be a core part of the working product.
- Solana must be meaningfully used.
- Project must be built during the hackathon. Existing projects require a clearly separate feature built from Dec 1 and described in README. This repository began empty for the project.
- Working build required. Slides, mockups or concept video alone are insufficient.
- Do not reskin a Builder Kit recipe. See `BUILD_PLAN.md` §16 for how Gekko Studio differs from the kit recipes. Do not add an issuer leaderboard or any ranking.
- Do not leak API keys or fabricate results.
- Submission requirements (README sections titled exactly `How Coingecko API is used` and `How Solana is used`, `.env.example`, 2-4 screenshots, public repository, live demo or repository fallback, public video under 3 minutes, attribution and build-in-public tags) are listed in the `BUILD_PLAN.md` §15 checklist, with each item's verification status. That checklist is the single source. The README title keeps the kit's verbatim "Coingecko" spelling.
- Deadlines (Analyst access form, submission, winners) are in the `BUILD_PLAN.md` header, which is the single source. The Analyst form deadline still requires source confirmation. Submit the form before it regardless.
- Attribute CoinGecko data wherever displayed (and GeckoTerminal for onchain data), per §5.
- Build in public on X and tag `@coingecko_api` and `@superteam` when sharing project progress.

A real swap is not mandatory for the Trading track according to its FAQ, which accepts paper trading (from earlier research; **source confirmation required**, because the FAQ answers could not be read during the December 8 audit). The Consumer Apps listing requires meaningful Solana integration, so do not rely on a paper simulation alone. Use real Solana onchain data and/or wallet integration even if real execution is blocked by eligibility or safety checks.

## 12. When blocked or uncertain

1. State exactly what is unknown and why it matters.
2. Check current official docs or live provider responses.
3. Show evidence and distinguish documented facts, tested results and assumptions.
4. Propose the smallest diagnostic step.
5. Ask the user before changing product scope, visual identity, security posture or using funds.
6. Fail closed for purchase eligibility. Keep non-transactional product experiences available.
