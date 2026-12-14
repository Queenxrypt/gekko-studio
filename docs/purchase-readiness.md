# Purchase readiness

Written December 14, 2026. This is an engineering document, not legal advice. Buying is switched off in Gekko Studio. Nothing here approves a product or sets a launch date.

Words used below:
- **Tested with stand-ins:** automated tests with made-up accounts and services.
- **Simulated on mainnet:** a real unsigned Jupiter order, run through Solana's read-only `simulateTransaction`. Nothing is signed or sent.
- **Real-wallet test:** a person signs a real transaction. **None has been done.**

## 1. How the four layers fit together

| Layer | Question | Where |
|---|---|---|
| Discovery | Is this the token it says it is, and is it publicly offered? | `src/lib/catalogue/status.ts` |
| Product information | What does it give you, who can buy, what can the issuer do? | `src/lib/catalogue/issuer-facts.ts` |
| Eligibility | May this person, with this wallet, buy this product? | G4, `src/lib/trade/eligibility.ts` |
| Execution | Is this exact order safe to sign? | G1-G3, G5, G6, the transaction check and the release switch |

A product can be in Discover without being available to buy. Being listed never means it is suitable or purchasable.

## 2. The checks

| Check | Passes when | Blocks or stays unresolved when | Told to the buyer, not a block |
|---|---|---|---|
| G1 Right token | The address comes from the issuer, matches CoinGecko now and exists onchain | Any source disagrees, is missing or cannot be read; the product is not in the confirmed catalogue | None |
| G2 What the issuer can do | Every power is understood, described in product details and, where recorded, held by the same address as before | Non-transferable token, unknown extension, unreadable setting, active transfer hook, a new power, or a power that moved to another address | Freeze, pause, move or burn, mint, fees, amount multiplier |
| G3 Token and wallet status | Read less than 60 seconds ago, not paused, and the buyer's token account is usable | Paused, frozen account, wallets need issuer approval, or a multiplier change within 30 minutes | None |
| G4 Issuer terms and who can buy | A person has verified the issuer's terms, and a provider has confirmed the checks that product needs | Always unresolved today | The issuer's restrictions |
| G5 Market price | This order's price is within 5% of CoinGecko's price for the same token | No current price, or a price more than 5% away | A price more than 2% worse; pool figures as context |
| G6 This order | Fresh, exact and within the limits on impact, slippage, fees and total cost | Anything missing, expired, mismatched or over a limit | Cost above 1%, slippage above 0.5% |

After the six checks, two more things must hold on the server: the product is on the release list, and the transaction check accepts the exact bytes to be signed.

The numeric limits in `src/lib/trade/policy.ts` are **proposed** and need the project owner's approval.

## 3. How other platforms handle this

These are observations, not permission for Gekko Studio to do the same.

| Platform | What it does | Useful technically | Needs the issuer | Needs legal advice |
|---|---|---|---|---|
| Jupiter | No identity checks; [tells users to check the issuer's terms](https://docs.jup.ag/user-docs/trade/spot/tokenized-stocks.md) | Routing, order and execute API (used here) | No | Whether an app may rely on the same approach |
| Phantom | [Blocks features by region](https://help.phantom.com/hc/en-us/articles/36291719105299-If-a-feature-is-unavailable-in-your-country-or-region) and [warns about issuer control](https://help.phantom.com/hc/en-us/articles/44063915243283-Trade-tokenized-stocks-in-Phantom) | Plain warnings before buying (built here); region signal (not built) | Not known | Whether a region block is enough |
| xStocks | [Expects distributors to assess their own licensing](https://docs.xstocks.fi/docs/exchange-integration.md) | Published token list (used here) | Distribution terms | Own licensing position |
| Ondo | [Partners agree not to offer in prohibited places](https://docs.ondo.finance/ondo-global-markets/eligibility); [limits also cover the open market](https://docs.ondo.finance/ondo-stocks/secondary-market-restrictions.md) | Published addresses (used here) | Partner agreement | Open-market sales through an interface |
| Backpack | [Needs a verified account to redeem](https://support.backpack.exchange/backpack-securities/eligibility-and-access.md) | None | Whether its country rules cover open-market buyers | Same question |

On April 13, 2026, SEC staff published a non-binding statement about interfaces and US broker registration. It does not cover other countries, issuer contracts or other laws. A lawyer should say whether it helps.

## 4. What exists and what is missing

| Area | Built | Missing |
|---|---|---|
| Issuer eligibility and geography | Restrictions recorded per issuer; an interface where each product asks for its own checks | A provider, a person's review of the terms, and passing the provider's state to the browser (fixed at "not configured" in `TradeView`) |
| Wallet connection and account checks | Wallet Standard; balances; frozen and approval-only accounts | Real-wallet test on more than one wallet |
| Quotes and routes | Live, without a wallet address | None known |
| Quote expiry | 30-second limit plus the market maker's own deadline | None known |
| Fees, slippage, impact | Limits and warnings | Approval of the limits |
| Transaction decoding | Legacy and version 0 messages, and address tables. Both formats go through the same checks | No legacy order has been seen yet, so that path is tested only with made-up transactions |
| Simulation | Checked when the order is issued and again before it is sent | A dependable RPC |
| Recipient and amount | Compared across every writable account | Real-wallet test |
| Unexpected instructions | Only known routers and setup steps are allowed | New router versions are refused until added |
| Signature | Byte-for-byte match and a valid signature | Wallets that alter transactions will be refused |
| Shared order store | Client, one-time claim, and tests against a local Redis stand-in | A real store, which is not set up |
| RPC reliability | Fails closed | Chosen provider, fallback and monitoring |
| Confirmation and balances | Reads the signature from Solana for about 30 seconds | Finding the result later if the page is closed; the balance change after a real purchase |
| Failure handling | Separate messages for declined, expired, failed and unknown | Support process and incident plan |
| Warnings and confirmation | Issuer powers and costs listed; a required tick box before signing | Wording approved by a lawyer. **The tick box is not proof of eligibility.** |

### What the transaction check does

It reads the exact bytes the wallet would sign and refuses them unless all of this is true:
1. Every instruction is compute budget, token account setup for the buyer, wrapping the agreed SOL, or one known swap service.
2. In a test run on Solana, the buyer receives at least the minimum of the right token, in an account they own.
3. The buyer pays no more than agreed, and SOL costs stay under 0.005 SOL.
4. No other token goes down, and nobody gains the power to spend, take over or close the buyer's token accounts.
5. The purchased tokens do not arrive frozen.
6. The wallet did not change while the check ran.

If it cannot run, no order is offered. A simulation describes one moment: the result can still change before the transaction lands.

**Limits:**
- Freezing is checked only for the buyer's accounts of the purchased token. If an order froze an account holding a different token, this check would not notice.
- When paying with SOL, an overspend smaller than the 0.005 SOL fee limit is not separated from fees.
- The devnet path is not usable: these tokens and Jupiter's routes exist only on mainnet.

### Simulated on mainnet, December 14, 2026, 16:53 UTC

Nine unsigned orders for NVDAx (USDC and SOL), AAPLx, SPYx, NVDAon, Backpack NVDA, XAUT0, PAXG and DGLD went through three routers (JupiterZ, DFlow, OKX). The check accepted all nine. It refused all nine when told to expect a different wallet. G6 refused one, NVDAx with SOL, because its 1.2% slippage was above the 1% limit.

An earlier run found two faults, now fixed and tested: DFlow's two-step swap was refused, and a wallet trading at the same moment caused false refusals.

## 5. Staged checklist

"Blocks" says whether it holds back every product or only some.

### Stage 1: before any real transaction

| # | Requirement | Today | Type | How it is tested | Done when | Blocks |
|---|---|---|---|---|---|---|
| 1 | Legal advice on offering these products through an interface | Missing | Legal | Not testable | Written advice names the countries and products | All |
| 2 | Issuer terms read by a person, current documents | Automated research only | Legal, issuer | `issuer-terms.test.ts` | Record marked verified with name, date and sources, no open questions | Each product |
| 3 | Issuer confirms third-party offering | Not stated by any issuer | Issuer | Not testable | Written answer on file | Each product |
| 4 | Eligibility decision for the test buyer | No provider | Operational, legal | `eligibility.test.ts` | Provider decision covers every check the product needs | All |
| 5 | Limits approved | Proposed | Operational | `gate.test.ts` | Owner approves each number | All |
| 6 | Order store set up | Missing | Operational (may cost) | `order-store.integration.test.ts` against the real store | 100 parallel claims give exactly 1 success; an outage gives 0 orders | All |
| 7 | RPC provider chosen | Public endpoint in testing | Operational (may cost) | Repeat the mainnet simulations | 200 checks with no more than 1% unavailable | All |
| 8 | Transaction check against live orders | 9 of 9 accepted | Engineering | Simulation on mainnet | 50 orders per product with no wrong acceptance and every refusal explained | Each product |

### Stage 2: controlled test by the project owner

| # | Requirement | Today | Type | How it is tested | Done when | Blocks |
|---|---|---|---|---|---|---|
| 9 | One small real purchase per product | Not done | Operational | Real wallet, eligible person, explicit approval each time | Amount received is at or above the minimum and Portfolio shows it | Each product |
| 10 | Decline, expiry and closing the page | Stand-ins only | Engineering | Real wallet | No double purchase and the right message each time | All |
| 11 | Finding the result after "not known yet" | Missing | Engineering | Stand-ins, then real wallet | The result appears after reopening the page | All |
| 12 | Selling back | Not built | Engineering, product decision | Real wallet | Buyer knows how to sell before buying | All |

### Stage 3: small public release

| # | Requirement | Today | Type | How it is tested | Done when | Blocks |
|---|---|---|---|---|---|---|
| 13 | Real eligibility checks for the public | Missing | Legal, operational (costs) | Provider sandbox, including refusals | Every refusal reason is tested and none is bypassed | All |
| 14 | Monitoring, support and an off switch | Off switch built (needs a deploy) | Operational | Drill | Buying stops within an agreed time | All |
| 15 | Independent security review | Not done | Operational (costs) | Outside reviewer | No open serious findings | All |
| 16 | Release list | Empty | Operational | `service.test.ts` | Only products that completed stages 1 and 2 | Each product |

Start with two or three products. The other products do not need to be ready.

## 6. Candidates for the first controlled test

Chosen for clear token identity and working orders in simulation. This is not investment advice, and **none is approved**.

| Product | Why | What could stop it |
|---|---|---|
| PAXG (Paxos) | Named issuer, published address, no country list found, one token is one ounce | No list found does not mean everyone may buy. Issuer can freeze and burn. About 1% slippage |
| XAUT0 (Tether) | Published address. The token’s settings give the issuer two powers: freezing accounts and creating more tokens | A bridged token with its own structure. Several countries excluded; US limited to qualified investors |
| NVDAx (xStocks) | Active market, quotes with no slippage | Long list of excluded countries, which also applies to open-market buyers. Issuer can move or burn. July and September 2026 prospectus updates not read |
| NVDAon (Ondo) | Same asset, same quality of quote | Excluded or professional-only in many countries. Partner terms may apply to the interface |

DGLD also worked in simulation but had a poor price for small orders. Backpack's country rules for open-market buyers are unclear, so it should wait. Securitize's own site confirms its nine token addresses, but those tokens can only be held by wallets it approves, so they stay out. VNXAU is still being checked with the issuer.
