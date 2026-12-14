/**
 * TEST FIXTURES ONLY. Never import from application code.
 *
 * Builders for purchase tests. The approvals here are invented to exercise the
 * pass path in tests. They are not evidence about any product, and nothing
 * here shows that a live purchase works.
 */
import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import { base58Encode } from "./bytes";
import type { EligibilityDecision } from "./eligibility";
import type { Review } from "./evidence";
import type { GateInputs } from "./gate";
import type { IssuerTermsRecord } from "./issuer-terms";
import { parseJupiterOrder } from "./jupiter";
import { PURCHASE_POLICY, type PurchasePolicy } from "./policy";
import type { SolanaMarketContext } from "./solana-market";
import { JUP_QUOTE_SOL_AAPLX, RPC_AAPLX_WITH_CLOCK } from "./test-fixtures";
import { parseTokenState } from "./token-state";
import { WRAPPED_SOL_MINT } from "./tokens";

export const NOW = Date.parse("2026-12-10T12:00:00Z");
export const AAPLX = TOKENISED_PRODUCTS.find((p) => p.id === "apple-xstocks-aaplx")!;
export const TAKER = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"; // shape-valid address, test only

export const tokenState = parseTokenState(AAPLX.mint, RPC_AAPLX_WITH_CLOCK, new Date(NOW - 1_000).toISOString());

export const REVIEW: Review = {
  reviewer: "Test reviewer",
  reviewerKind: "human",
  reviewedOn: "2026-12-01",
  sources: [{ title: "Test source", url: "https://example.test", retrievedOn: "2026-12-01" }],
};

export const TERMS: IssuerTermsRecord = {
  status: "verified",
  version: "v1",
  researchNote: "Test terms.",
  review: REVIEW,
  restrictions: { complete: true, prohibited: ["US"], conditional: [{ jurisdiction: "CH", condition: "Professional clients only" }], persons: [] },
  secondaryMarket: "permitted",
  thirdPartyOffering: "permitted",
  requiredChecks: ["residence", "us-person", "sanctions"],
  outstanding: [],
};

export const decision = (over: Partial<EligibilityDecision> = {}): EligibilityDecision => ({
  wallet: TAKER,
  productId: AAPLX.id,
  termsVersion: "v1",
  outcome: "eligible",
  method: "verification-provider",
  provider: "Test provider",
  jurisdiction: "DE",
  checksCompleted: ["residence", "us-person", "sanctions"],
  conditionsMetFor: [],
  verifiedAt: "2026-12-01T00:00:00Z",
  expiresAt: "2027-01-01T00:00:00Z",
  ...over,
});

export const LIVE_MATCHED: Extract<ProductLiveContext, { state: "live" }> = {
  state: "live",
  fetchedAt: new Date(NOW).toISOString(),
  view: {
    productId: AAPLX.id,
    check: { status: "matched", tokenId: "apple-xstock", tokenName: "Apple xStock", issuerId: "xstocks-ecosystem", issuerName: "xStocks", networkCount: 3 },
    market: { currentPrice: 280, priceChangePercentage24h: 0, marketCap: 1e8, totalVolume: 2_000_000, high24h: null, low24h: null, lastUpdated: null, providerStale: false },
    marketNote: null,
  },
};

export const SOLANA_MARKET: Extract<SolanaMarketContext, { state: "live" }> = {
  state: "live",
  fetchedAt: new Date(NOW - 10_000).toISOString(),
  market: {
    mint: AAPLX.mint,
    pools: [
      { address: "PoolA", venue: "raydium-clmm", liquidityUsd: 400_000, volume24hUsd: 90_000, priceUsd: 281 },
      { address: "PoolB", venue: "orca", liquidityUsd: 200_000, volume24hUsd: 30_000, priceUsd: 279 },
    ],
  },
};

/** Verified terms and the release switch on, for AAPLx only. Test-only: the shipped policy has neither. */
export const APPROVE_ALL: PurchasePolicy = {
  ...PURCHASE_POLICY,
  release: { enabled: true, productIds: [AAPLX.id] },
  issuerTerms: { [AAPLX.id]: TERMS },
};

export const jupiterOrder = { ...parseJupiterOrder(JUP_QUOTE_SOL_AAPLX), inUsdValue: 4.9, outUsdValue: 4.889 };

/** Every input good, with everything approved. */
export const PASSING: GateInputs = {
  product: AAPLX,
  coingecko: LIVE_MATCHED,
  solanaMarket: SOLANA_MARKET,
  tokenState,
  userAccount: { state: "none" },
  wallet: TAKER,
  eligibility: { state: "decided", decision: decision() },
  quote: { order: jupiterOrder, requestedInputMint: WRAPPED_SOL_MINT, requestedAmount: "100000000", receivedAtMs: NOW - 2_000 },
  quoteError: null,
  nowMs: NOW,
  policy: APPROVE_ALL,
};

// ---------- Signed transactions, with real Ed25519 keys made for each test run ----------

export interface TestWallet {
  address: string;
  key: Uint8Array;
  privateKey: KeyObject;
}

export function testWallet(): TestWallet {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const key = new Uint8Array(publicKey.export({ format: "der", type: "spki" }).subarray(-32));
  return { address: base58Encode(key), key, privateKey };
}

/** An unsigned version 0 transaction whose required signers are `signers`. `payload` stands in for the instructions. */
export function unsignedTransaction(signers: readonly TestWallet[], payload: readonly number[] = [1, 2, 3]): Uint8Array {
  const message = [0x80, signers.length, 0, 0, signers.length, ...signers.flatMap((s) => [...s.key]), ...payload];
  return Uint8Array.from([signers.length, ...new Array<number>(signers.length * 64).fill(0), ...message]);
}

/** Adds one signature in the given signer slot. */
export function signTransactionWith(tx: Uint8Array, wallet: TestWallet, slot = 0): Uint8Array {
  const signed = tx.slice();
  const message = tx.slice(1 + tx[0] * 64);
  signed.set(sign(null, message, wallet.privateKey), 1 + slot * 64);
  return signed;
}
