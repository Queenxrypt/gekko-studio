import "server-only";

import { productLiveContext, type AssetLiveView, type ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { describeJupiterError, JupiterError, type JupiterClient } from "@/lib/jupiter/client";
import { describeRpcError, RpcError, type SolanaReader, type WalletRead } from "@/lib/solana/rpc";
import type { SignatureStatus } from "@/lib/solana/parse";
import { firstSignature, base64ToBytes } from "./bytes";
import { isRawAmount } from "./decimal";
import { evaluateGate, PURCHASE_POLICY, type GateResult, type PurchasePolicy, type UserAccountState } from "./gate";
import type { ExecuteOutcome, JupiterOrder } from "./jupiter";
import { ORDER_TTL_MS } from "./swap-input";
import type { TokenState } from "./token-state";
import { INPUT_TOKENS, isInputTokenId, isSolanaAddress, type InputTokenId } from "./tokens";

/**
 * Server-side Trade logic behind the /api/trade routes. Dependencies are
 * injected so every path, including the gate refusing to build a
 * transaction, is unit-tested without network access.
 *
 * Safety properties:
 * - A quote never carries a transaction (no taker is sent).
 * - A transaction is requested from Jupiter only after G1-G5 pass on freshly
 *   read data, and returned only if G6 then passes on that order.
 * - /execute accepts only a requestId this server issued, for the same
 *   product, within the order lifetime, and only once.
 */

export interface TradeDeps {
  products: readonly TokenisedProduct[];
  reader: SolanaReader;
  jupiter: JupiterClient;
  getAssetLive: (assetId: string) => Promise<AssetLiveView>;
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

interface IssuedOrder {
  productId: string;
  taker: string;
  issuedAtMs: number;
  used: boolean;
}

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
  const issued = new Map<string, IssuedOrder>();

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

  async function preGate(product: TokenisedProduct, taker: string | null) {
    const [coingecko, tokenState, wallet] = await Promise.all([
      liveContext(product),
      deps.reader.readTokenState(product.mint).catch(() => null),
      taker ? deps.reader.readWallet(taker, product.mint).catch(() => null) : Promise.resolve(null),
    ]);
    const userAccount: UserAccountState = taker === null ? { state: "no-wallet" } : wallet ? wallet.product.account : { state: "unavailable" };
    return { coingecko, tokenState, userAccount };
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
      const taker = params.taker;
      const pre = await preGate(v.product, taker);
      const nowMs = deps.now();
      const before = evaluateGate({ product: v.product, ...pre, quote: null, quoteError: null, nowMs, policy });
      // G1-G5 must pass before Jupiter is even asked for a transaction.
      if (before.checks.slice(0, 5).some((c) => c.outcome !== "pass")) {
        return { ok: false, status: 403, error: "purchase-blocked", message: "Purchase checks have not passed.", gate: before };
      }
      let order: JupiterOrder;
      try {
        order = await deps.jupiter.order({ inputMint: INPUT_TOKENS[v.input].mint, outputMint: v.product.mint, amount: v.amount, taker });
      } catch (error) {
        return jupiterFailure(error);
      }
      const receivedAtMs = deps.now();
      const gate = evaluateGate({
        product: v.product,
        ...pre,
        quote: { order, requestedInputMint: INPUT_TOKENS[v.input].mint, requestedAmount: v.amount, receivedAtMs },
        quoteError: null,
        nowMs: receivedAtMs,
        policy,
      });
      if (!gate.purchaseAllowed) {
        return { ok: false, status: 403, error: "purchase-blocked", message: "The live order did not pass its checks.", gate };
      }
      if (order.buildError || !order.transaction) {
        return fail(422, "order-not-buildable", order.buildError?.message ?? "Jupiter returned no transaction to sign.");
      }
      issued.set(order.requestId, { productId: v.product.id, taker, issuedAtMs: receivedAtMs, used: false });
      return { ok: true, order, receivedAt: new Date(receivedAtMs).toISOString(), gate };
    },

    async execute(params) {
      const product = findProduct(params.productId);
      if (!product) return fail(404, "unknown-product", "This product is not in the Gekko Studio catalogue.");
      if (typeof params.requestId !== "string" || typeof params.signedTransaction !== "string") {
        return fail(400, "invalid-request", "A request ID and a signed transaction are required.");
      }
      const entry = issued.get(params.requestId);
      if (!entry || entry.productId !== product.id) return fail(404, "unknown-order", "This order was not issued by Gekko Studio. Get a fresh order.");
      if (entry.used) return fail(409, "already-submitted", "This order was already submitted. It will not be sent twice.");
      if (deps.now() - entry.issuedAtMs > ORDER_TTL_MS) return fail(410, "order-expired", "This order expired. Get a fresh order and review it again.");
      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(params.signedTransaction);
      } catch {
        return fail(400, "invalid-transaction", "The signed transaction could not be read.");
      }
      if (firstSignature(bytes) === null) return fail(400, "unsigned-transaction", "The transaction is not signed.");

      // Re-check the gate on fresh data immediately before submission.
      const pre = await preGate(product, entry.taker);
      const gate = evaluateGate({ product, ...pre, quote: null, quoteError: null, nowMs: deps.now(), policy });
      if (gate.checks.slice(0, 5).some((c) => c.outcome !== "pass")) {
        return { ok: false, status: 403, error: "purchase-blocked", message: "Purchase checks no longer pass.", gate };
      }
      entry.used = true; // before the network call: never submit twice
      try {
        return { ok: true, outcome: await deps.jupiter.execute(params.signedTransaction, params.requestId) };
      } catch (error) {
        if (error instanceof JupiterError && (error.kind === "timeout" || error.kind === "network")) {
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
