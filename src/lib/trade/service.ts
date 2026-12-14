import "server-only";

import { productLiveContext, type AssetLiveView, type ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { describeJupiterError, JupiterError, type JupiterClient } from "@/lib/jupiter/client";
import { describeRpcError, RpcError, type SolanaReader, type WalletRead } from "@/lib/solana/rpc";
import type { SignatureStatus } from "@/lib/solana/parse";
import { base64ToBytes } from "./bytes";
import { isRawAmount } from "./decimal";
import { NOT_AVAILABLE_YET } from "./buy-status";
import type { EligibilityProvider, EligibilityState } from "./eligibility";
import { evaluateGate, passesBeforeOrder, type GateResult, type UserAccountState } from "./gate";
import type { ExecuteOutcome, JupiterOrder } from "./jupiter";
import type { IssuedOrder, OrderStore } from "./order-store";
import { isReleased, PURCHASE_POLICY, type PurchasePolicy } from "./policy";
import type { SolanaMarketContext } from "./solana-market";
import { freshness, ORDER_TTL_MS } from "./swap-input";
import type { TokenState } from "./token-state";
import { INPUT_TOKENS, isInputTokenId, isSolanaAddress, type InputTokenId } from "./tokens";
import { parseTransaction, type ParsedTransaction } from "./transaction";
import { isSignedBy, messageHash } from "./transaction.server";
import type { TransactionVerifier } from "./verifier.server";

/**
 * Server-side Trade logic behind the /api/trade routes. Dependencies are
 * injected so every path, including the gate refusing to build a
 * transaction, is unit-tested without network access.
 *
 * Safety properties:
 * - Purchases are off unless the product is on the release list (policy.ts).
 *   That is checked first, before anything is read or requested.
 * - A quote never carries a transaction (no taker is sent).
 * - A transaction is requested from Jupiter only after G1-G4 pass on freshly
 *   read data, and returned only if all six checks pass on that order AND the
 *   transaction itself was decoded, checked and simulated (verifier.server.ts).
 * - Issued orders live in a store shared by every server instance. Without
 *   one, no order is issued and nothing is submitted.
 * - /execute accepts only an order this app issued, for the same product and
 *   within its lifetime. The signed transaction must be byte for byte the one
 *   that was issued and carry a valid signature by the same wallet. All six
 *   checks and the transaction check then run again, and an atomic claim
 *   allows one submission, ever.
 */

export interface TradeDeps {
  products: readonly TokenisedProduct[];
  reader: SolanaReader;
  jupiter: JupiterClient;
  getAssetLive: (assetId: string) => Promise<AssetLiveView>;
  getSolanaMarket: (mint: string) => Promise<SolanaMarketContext>;
  /** Null when not configured: orders are then refused. */
  orderStore: OrderStore | null;
  /** Null when transactions cannot be checked: orders are then refused. */
  verifier: TransactionVerifier | null;
  /** None exists yet. Without one, eligibility is "not configured" and G4 stays unresolved. */
  eligibility?: EligibilityProvider;
  now: () => number;
  policy?: PurchasePolicy;
}

export type Failure = { ok: false; status: number; error: string; message: string };
const fail = (status: number, error: string, message: string): Failure => ({ ok: false, status, error, message });

export interface QuoteResult {
  ok: true;
  order: JupiterOrder;
  receivedAt: string;
  tokenState: TokenState | null;
  tokenStateError: string | null;
}

export interface OrderResult {
  ok: true;
  order: JupiterOrder;
  receivedAt: string;
  gate: GateResult;
}

export interface BlockedResult {
  ok: false;
  status: 403;
  error: "purchase-blocked";
  message: string;
  gate: GateResult;
}

const STORE_UNAVAILABLE = fail(503, "order-store-unavailable", "Orders cannot be recorded safely right now, so none can be issued or submitted. Nothing was sent.");
const NOT_RELEASED = fail(403, "purchases-off", NOT_AVAILABLE_YET);
const UNCHECKED = fail(503, "transaction-unchecked", "The order’s transaction could not be checked right now, so it was not offered or sent. Try again shortly.");
const ORDER_EXPIRED = fail(410, "order-expired", "This order expired. Get a fresh order and review it again.");

export interface TradeService {
  quote(params: { productId: unknown; input: unknown; amount: unknown }): Promise<QuoteResult | Failure>;
  wallet(params: { owner: unknown; productId: unknown }): Promise<({ ok: true } & WalletRead) | Failure>;
  order(params: { productId: unknown; input: unknown; amount: unknown; taker: unknown }): Promise<OrderResult | BlockedResult | Failure>;
  execute(params: { productId: unknown; requestId: unknown; signedTransaction: unknown }): Promise<{ ok: true; outcome: ExecuteOutcome } | BlockedResult | Failure>;
  signature(params: { signature: unknown }): Promise<({ ok: true } & SignatureStatus) | Failure>;
}

function rpcFailure(error: unknown): Failure {
  if (error instanceof RpcError) return fail(error.kind === "rate-limited" ? 429 : 502, `rpc-${error.kind}`, describeRpcError(error.kind));
  throw error;
}

function jupiterFailure(error: unknown): Failure {
  if (error instanceof JupiterError) {
    const status = error.kind === "rejected" ? 422 : error.kind === "rate-limited" ? 429 : 502;
    return fail(status, `jupiter-${error.kind}`, describeJupiterError(error));
  }
  throw error;
}

export function createTradeService(deps: TradeDeps): TradeService {
  const policy = deps.policy ?? PURCHASE_POLICY;

  function findProduct(productId: unknown): TokenisedProduct | null {
    return typeof productId === "string" ? (deps.products.find((p) => p.id === productId) ?? null) : null;
  }

  function validateSwap(params: { productId: unknown; input: unknown; amount: unknown }):
    | { ok: true; product: TokenisedProduct; input: InputTokenId; amount: string }
    | Failure {
    const product = findProduct(params.productId);
    if (!product) return fail(404, "unknown-product", "This product is not in the Gekko Studio catalogue.");
    if (!isInputTokenId(params.input)) return fail(400, "invalid-input-token", "Choose SOL or USDC as the input token.");
    if (!isRawAmount(params.amount) || BigInt(params.amount) === BigInt(0)) {
      return fail(400, "invalid-amount", "The amount must be a positive whole number of base units.");
    }
    return { ok: true, product, input: params.input, amount: params.amount };
  }

  async function liveContext(product: TokenisedProduct): Promise<ProductLiveContext> {
    try {
      return productLiveContext(await deps.getAssetLive(product.assetId), product.id);
    } catch {
      return { state: "unavailable", reason: "network" };
    }
  }

  async function checkEligibility(wallet: string, productId: string): Promise<EligibilityState> {
    if (!deps.eligibility) return { state: "not-configured" };
    const terms = Object.hasOwn(policy.issuerTerms, productId) ? policy.issuerTerms[productId] : null;
    try {
      return await deps.eligibility.check({ wallet, productId, termsVersion: terms?.version ?? null, requiredChecks: terms?.requiredChecks ?? [] });
    } catch {
      return { state: "unavailable" };
    }
  }

  /** Decode, check and simulate the transaction. Null when it is fine, otherwise the refusal. */
  async function transactionProblem(bytes: Uint8Array, order: JupiterOrder, taker: string): Promise<Failure | null> {
    if (!deps.verifier) return UNCHECKED;
    const expected = { taker, inputMint: order.inputMint, outputMint: order.outputMint, inAmount: BigInt(order.inAmount), minOutAmount: BigInt(order.otherAmountThreshold) };
    const result = await deps.verifier.verify(bytes, expected, policy.order.networkFeeMaxLamports).catch(() => ({ state: "unavailable" as const }));
    if (result.state === "ok") return null;
    return result.state === "unavailable" ? UNCHECKED : fail(422, "transaction-rejected", `${result.problems[0] ?? "The order’s transaction did not pass its checks."} Nothing was sent.`);
  }

  /** Everything the gate needs except the order itself, read now. */
  async function readGateInputs(product: TokenisedProduct, taker: string) {
    const [coingecko, tokenState, walletRead, solanaMarket, eligibility] = await Promise.all([
      liveContext(product),
      deps.reader.readTokenState(product.mint).catch(() => null),
      deps.reader.readWallet(taker, product.mint).catch(() => null),
      deps.getSolanaMarket(product.mint).catch((): SolanaMarketContext => ({ state: "unavailable", reason: "network" })),
      checkEligibility(taker, product.id),
    ]);
    const userAccount: UserAccountState = walletRead ? walletRead.product.account : { state: "unavailable" };
    return { product, coingecko, tokenState, userAccount, solanaMarket, eligibility, wallet: taker, quoteError: null, policy };
  }

  return {
    async quote(params) {
      const v = validateSwap(params);
      if (!v.ok) return v;
      const token = INPUT_TOKENS[v.input];
      let tokenState: TokenState | null = null;
      let tokenStateError: string | null = null;
      const statePromise = deps.reader.readTokenState(v.product.mint).then(
        (s) => {
          tokenState = s;
        },
        (error: unknown) => {
          tokenStateError = error instanceof RpcError ? describeRpcError(error.kind) : "Token state could not be read.";
        },
      );
      try {
        // No taker: Jupiter returns a quote and no transaction.
        const order = await deps.jupiter.order({ inputMint: token.mint, outputMint: v.product.mint, amount: v.amount });
        await statePromise;
        return {
          ok: true,
          order: { ...order, transaction: null },
          receivedAt: new Date(deps.now()).toISOString(),
          tokenState,
          tokenStateError,
        };
      } catch (error) {
        await statePromise;
        return jupiterFailure(error);
      }
    },

    async wallet(params) {
      const product = findProduct(params.productId);
      if (!product) return fail(404, "unknown-product", "This product is not in the Gekko Studio catalogue.");
      if (!isSolanaAddress(params.owner)) return fail(400, "invalid-owner", "That is not a Solana wallet address.");
      try {
        return { ok: true, ...(await deps.reader.readWallet(params.owner, product.mint)) };
      } catch (error) {
        return rpcFailure(error);
      }
    },

    async order(params) {
      const v = validateSwap(params);
      if (!v.ok) return v;
      if (!isSolanaAddress(params.taker)) return fail(400, "invalid-taker", "Connect a wallet before requesting an order.");
      if (!isReleased(v.product.id, policy)) return NOT_RELEASED;
      const taker = params.taker;
      const pre = await readGateInputs(v.product, taker);
      const before = evaluateGate({ ...pre, quote: null, nowMs: deps.now() });
      // G1-G4 must pass before Jupiter is even asked for a transaction. G5 and G6 judge the order itself.
      if (!passesBeforeOrder(before)) {
        return { ok: false, status: 403, error: "purchase-blocked", message: "Purchase checks have not passed.", gate: before };
      }
      if (!deps.orderStore) return STORE_UNAVAILABLE;
      if (!deps.verifier) return UNCHECKED;
      let order: JupiterOrder;
      try {
        order = await deps.jupiter.order({ inputMint: INPUT_TOKENS[v.input].mint, outputMint: v.product.mint, amount: v.amount, taker });
      } catch (error) {
        return jupiterFailure(error);
      }
      const receivedAtMs = deps.now();
      const gate = evaluateGate({
        ...pre,
        quote: { order, requestedInputMint: INPUT_TOKENS[v.input].mint, requestedAmount: v.amount, receivedAtMs },
        nowMs: receivedAtMs,
      });
      if (!gate.purchaseAllowed) {
        return { ok: false, status: 403, error: "purchase-blocked", message: "The live order did not pass its checks.", gate };
      }
      if (order.buildError || !order.transaction) {
        return fail(422, "order-not-buildable", order.buildError?.message ?? "Jupiter returned no transaction to sign.");
      }
      let tx: ParsedTransaction;
      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(order.transaction);
        tx = parseTransaction(bytes);
      } catch {
        return fail(422, "order-not-buildable", "The order’s transaction has a format Gekko Studio cannot check, so it was not offered for signing.");
      }
      if (!tx.signers.some((s) => s.address === taker)) {
        return fail(422, "order-not-buildable", "The order’s transaction is not for your wallet, so it was not offered for signing.");
      }
      const refused = await transactionProblem(bytes, order, taker);
      if (refused) return refused;
      try {
        await deps.orderStore.save(order.requestId, {
          productId: v.product.id,
          input: v.input,
          amount: v.amount,
          taker,
          issuedAtMs: receivedAtMs,
          messageHash: messageHash(tx.message),
          order: { ...order, transaction: null },
        });
      } catch {
        return STORE_UNAVAILABLE;
      }
      return { ok: true, order, receivedAt: new Date(receivedAtMs).toISOString(), gate };
    },

    async execute(params) {
      const product = findProduct(params.productId);
      if (!product) return fail(404, "unknown-product", "This product is not in the Gekko Studio catalogue.");
      if (typeof params.requestId !== "string" || typeof params.signedTransaction !== "string") {
        return fail(400, "invalid-request", "A request ID and a signed transaction are required.");
      }
      if (!isReleased(product.id, policy)) return NOT_RELEASED;
      const requestId = params.requestId;
      if (!deps.orderStore) return STORE_UNAVAILABLE;
      let entry: IssuedOrder | null;
      try {
        entry = await deps.orderStore.get(requestId);
      } catch {
        return STORE_UNAVAILABLE;
      }
      if (!entry || entry.productId !== product.id) return fail(404, "unknown-order", "This order was not issued by Gekko Studio. Get a fresh order.");
      const { issuedAtMs, order, taker } = entry;
      const expired = () => freshness(issuedAtMs, deps.now(), ORDER_TTL_MS, order.expireAt).state === "expired";
      if (expired()) return ORDER_EXPIRED;

      let tx: ParsedTransaction;
      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(params.signedTransaction);
        tx = parseTransaction(bytes);
      } catch {
        return fail(400, "invalid-transaction", "The signed transaction could not be read.");
      }
      if (messageHash(tx.message) !== entry.messageHash) {
        return fail(400, "transaction-mismatch", "The signed transaction is not the one you reviewed. Nothing was sent.");
      }
      if (!isSignedBy(tx, taker)) return fail(400, "unsigned-transaction", "The transaction is not signed by the wallet that requested it. Nothing was sent.");

      // All six checks again, on fresh data and on the exact order that was reviewed.
      const gate = evaluateGate({
        ...(await readGateInputs(product, taker)),
        quote: { order, requestedInputMint: INPUT_TOKENS[entry.input].mint, requestedAmount: entry.amount, receivedAtMs: issuedAtMs },
        nowMs: deps.now(),
      });
      if (expired()) return ORDER_EXPIRED;
      if (!gate.purchaseAllowed) {
        return { ok: false, status: 403, error: "purchase-blocked", message: "Purchase checks no longer pass.", gate };
      }
      const refused = await transactionProblem(bytes, order, taker);
      if (refused) return refused;
      if (expired()) return ORDER_EXPIRED;
      // Last step before sending. Once claimed, the order can never be sent again, even if sending fails.
      try {
        if (!(await deps.orderStore.claim(requestId))) return fail(409, "already-submitted", "This order was already submitted. It will not be sent twice.");
      } catch {
        return STORE_UNAVAILABLE;
      }
      if (expired()) return ORDER_EXPIRED;
      try {
        return { ok: true, outcome: await deps.jupiter.execute(params.signedTransaction, requestId) };
      } catch (error) {
        // Only an explicit refusal proves that nothing was sent.
        if (error instanceof JupiterError && error.kind !== "rejected" && error.kind !== "rate-limited") {
          return fail(504, "outcome-unknown", "The swap was sent, but its result is not known yet. Check the explorer before trying again.");
        }
        return jupiterFailure(error);
      }
    },

    async signature(params) {
      if (typeof params.signature !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(params.signature)) {
        return fail(400, "invalid-signature", "That is not a transaction signature.");
      }
      try {
        return { ok: true, ...(await deps.reader.readSignatureStatus(params.signature)) };
      } catch (error) {
        return rpcFailure(error);
      }
    },
  };
}
