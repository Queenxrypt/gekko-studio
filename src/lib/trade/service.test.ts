import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import type { AssetLiveView } from "@/lib/catalogue/live-types";
import { JupiterError, type JupiterClient } from "@/lib/jupiter/client";
import { RpcError, type SolanaReader } from "@/lib/solana/rpc";
import { base58Encode, base64ToBytes, bytesToBase64 } from "./bytes";
import { readIssuedOrder } from "./client-api";
import type { IssuedOrder, OrderStore } from "./order-store";
import type { PurchasePolicy } from "./policy";
import { USDC_MINT } from "./tokens";
import { APPROVE_ALL, AAPLX, decision, jupiterOrder, LIVE_MATCHED, NOW, signTransactionWith, SOLANA_MARKET, testWallet, tokenState, unsignedTransaction } from "./purchase-test-fixtures";
import { createTradeService, type TradeDeps } from "./service";
import { addressOf, buildTransaction, fakeRpc, goodOutcome, solTransfer, STRANGER, TAKER_PRODUCT, tokenAccount, usualSwap, type World } from "./transaction-test-fixtures";
import { createTransactionVerifier, type TransactionVerifier } from "./verifier.server";

// Unit tests with test doubles for Jupiter, the RPC and the store. They do not show that a live purchase works.

const WALLET = testWallet();
const TAKER = WALLET.address;
const UNSIGNED = unsignedTransaction([WALLET]);
const SIGNED = signTransactionWith(UNSIGNED, WALLET);
const SIGNATURE = base58Encode(SIGNED.subarray(1, 65));

const live: AssetLiveView = {
  state: "live",
  rwaId: "apple",
  fetchedAt: new Date(NOW).toISOString(),
  products: { [AAPLX.id]: LIVE_MATCHED.view },
  unmappedSolanaTokens: [],
  marketFailure: null,
};

/** Test double only: the application has no in-memory store. */
function memoryStore() {
  const orders = new Map<string, IssuedOrder>();
  const claims = new Set<string>();
  const store: OrderStore = {
    save: vi.fn(async (id, order) => {
      if (orders.has(id)) throw new Error("exists");
      orders.set(id, order);
    }),
    get: vi.fn(async (id) => orders.get(id) ?? null),
    claim: vi.fn(async (id) => !claims.has(id) && Boolean(claims.add(id))),
  };
  return { store, orders };
}

function setup(policy?: PurchasePolicy, over: Partial<TradeDeps> = {}) {
  let now = NOW;
  let n = 0;
  const reader: SolanaReader = {
    readTokenState: vi.fn(async () => ({ ...tokenState, readAt: new Date(now).toISOString() })),
    readWallet: vi.fn(async () => ({
      solLamports: "2000000000",
      usdc: { totalRaw: "0", account: { state: "none" as const } },
      product: { totalRaw: "0", account: { state: "none" as const } },
      readAt: new Date(now).toISOString(),
    })),
    readSignatureStatus: vi.fn(async () => ({ state: "confirmed" as const, slot: 5 })),
  };
  const jupiter: JupiterClient = {
    order: vi.fn(async (req) => ({ ...jupiterOrder, requestId: `request-${++n}`, transaction: req.taker ? bytesToBase64(UNSIGNED) : null })),
    execute: vi.fn(async () => ({ status: "success" as const, signature: SIGNATURE, slot: "9", totalInputAmount: null, totalOutputAmount: "1746150" })),
  };
  const eligibility = { check: vi.fn(async () => ({ state: "decided" as const, decision: decision({ wallet: TAKER }) })) };
  const { store, orders } = memoryStore();
  // Stand-in for the transaction check. The real one runs in "the real transaction check" below.
  const verifier = { verify: vi.fn<TransactionVerifier["verify"]>(async () => ({ state: "ok", received: "1739536" })) };
  const getSolanaMarket = vi.fn(async () => ({ ...SOLANA_MARKET, fetchedAt: new Date(now).toISOString() }));
  const service = createTradeService({
    products: TOKENISED_PRODUCTS,
    reader,
    jupiter,
    getAssetLive: async () => live,
    getSolanaMarket,
    orderStore: store,
    verifier,
    eligibility,
    now: () => now,
    policy,
    ...over,
  });
  return { service, reader, jupiter, verifier, store, orders, eligibility, getSolanaMarket, advance: (ms: number) => (now += ms) };
}

const swap = { productId: AAPLX.id, input: "sol", amount: "100000000" };

async function issue(t: ReturnType<typeof setup>) {
  const r = await t.service.order({ ...swap, taker: TAKER });
  if (!r.ok) throw new Error(`order failed: ${JSON.stringify(r)}`);
  return { productId: AAPLX.id, requestId: r.order.requestId, signedTransaction: bytesToBase64(SIGNED) };
}

describe("trade service: quote", () => {
  it("never asks Jupiter for a transaction and strips any transaction", async () => {
    const { service, jupiter } = setup();
    const r = await service.quote(swap);
    expect(r.ok).toBe(true);
    expect(jupiter.order).toHaveBeenCalledWith({ inputMint: "So11111111111111111111111111111111111111112", outputMint: AAPLX.mint, amount: "100000000" });
    if (r.ok) {
      expect(r.order.transaction).toBeNull();
      expect(r.tokenState?.multiplier).toBe("1.0038023030588032");
    }
  });

  it("validates inputs and reports Jupiter rejections and rate limits", async () => {
    const { service, jupiter } = setup();
    expect(await service.quote({ ...swap, productId: "nope" })).toMatchObject({ ok: false, status: 404 });
    expect(await service.quote({ ...swap, input: "btc" })).toMatchObject({ ok: false, error: "invalid-input-token" });
    expect(await service.quote({ ...swap, amount: "1.5" })).toMatchObject({ ok: false, error: "invalid-amount" });
    expect(await service.quote({ ...swap, amount: "0" })).toMatchObject({ ok: false, error: "invalid-amount" });
    vi.mocked(jupiter.order).mockRejectedValueOnce(new JupiterError("rejected", "x", "Only USDC is available for swapping with Ondo tokens"));
    expect(await service.quote(swap)).toMatchObject({ ok: false, status: 422, message: expect.stringContaining("Only USDC") });
    vi.mocked(jupiter.order).mockRejectedValueOnce(new JupiterError("rate-limited", "x"));
    expect(await service.quote(swap)).toMatchObject({ ok: false, status: 429 });
  });

  it("still returns the quote when token state cannot be read, with the reason", async () => {
    const { service, reader } = setup();
    vi.mocked(reader.readTokenState).mockRejectedValueOnce(new RpcError("not-configured", "x"));
    expect(await service.quote(swap)).toMatchObject({ ok: true, tokenState: null, tokenStateError: "Solana network access is not configured on this server." });
  });
});

describe("trade service: order (shipped policy)", () => {
  it("refuses every recorded product before reading anything or asking Jupiter for a transaction", async () => {
    const { service, jupiter, store, reader, eligibility } = setup();
    for (const p of TOKENISED_PRODUCTS) {
      expect(await service.order({ ...swap, productId: p.id, taker: TAKER }), p.id).toMatchObject({ ok: false, status: 403, error: "purchases-off", message: "Buying isn’t available in Gekko yet." });
      expect(await service.execute({ productId: p.id, requestId: "r", signedTransaction: bytesToBase64(SIGNED) }), p.id).toMatchObject({ status: 403, error: "purchases-off" });
    }
    for (const call of [jupiter.order, jupiter.execute, store.save, store.get, store.claim, reader.readTokenState, reader.readWallet, eligibility.check]) expect(call).not.toHaveBeenCalled();
  });

  it("requires a wallet address", async () => {
    const { service } = setup(APPROVE_ALL);
    expect(await service.order({ ...swap, taker: "not an address" })).toMatchObject({ ok: false, error: "invalid-taker" });
  });
});

describe("trade service: order (test-only approve-all policy)", () => {
  it("returns an order with a transaction and records it without the transaction", async () => {
    const t = setup(APPROVE_ALL);
    const r = await t.service.order({ ...swap, taker: TAKER });
    expect(r).toMatchObject({ ok: true, gate: { status: "eligible" } });
    expect(t.jupiter.order).toHaveBeenCalledWith(expect.objectContaining({ taker: TAKER }));
    expect(t.orders.get("request-1")).toMatchObject({ taker: TAKER, amount: "100000000", messageHash: expect.stringMatching(/^[0-9a-f]{64}$/), order: { transaction: null } });
  });

  it("asks about the exact wallet, product and terms version, and blocks without a provider", async () => {
    const t = setup(APPROVE_ALL);
    await t.service.order({ ...swap, taker: TAKER });
    expect(t.eligibility.check).toHaveBeenCalledWith({ wallet: TAKER, productId: AAPLX.id, termsVersion: "v1", requiredChecks: ["residence", "us-person", "sanctions"] });
    for (const eligibility of [undefined, { check: async () => Promise.reject(new Error("down")) }]) {
      const u = setup(APPROVE_ALL, { eligibility });
      expect(await u.service.order({ ...swap, taker: TAKER })).toMatchObject({ status: 403, gate: { status: "unresolved" } });
      expect(u.jupiter.order).not.toHaveBeenCalled();
    }
  });

  it("refuses a released product whose other checks fail, and a product that is not on the release list", async () => {
    const t = setup({ ...APPROVE_ALL, issuerTerms: {} });
    expect(await t.service.order({ ...swap, taker: TAKER })).toMatchObject({ status: 403, error: "purchase-blocked" });
    expect(await t.service.order({ ...swap, productId: "apple-ondo-aaplon", taker: TAKER })).toMatchObject({ status: 403, error: "purchases-off" });
    expect(t.jupiter.order).not.toHaveBeenCalled();
  });

  it("offers nothing when the transaction check refuses, fails or does not exist", async () => {
    const checks: [TransactionVerifier | null, number][] = [
      [null, 503],
      [{ verify: async () => ({ state: "unavailable" }) }, 503],
      [{ verify: async () => Promise.reject(new Error("down")) }, 503],
      [{ verify: async () => ({ state: "rejected", problems: ["Bad."] }) }, 422],
    ];
    for (const [verifier, status] of checks) {
      const t = setup(APPROVE_ALL, { verifier });
      const r = await t.service.order({ ...swap, taker: TAKER });
      expect(r).toMatchObject({ ok: false, status });
      expect(JSON.stringify(r)).not.toContain(bytesToBase64(UNSIGNED));
      expect(t.store.save).not.toHaveBeenCalled();
    }
  });

  it("checks the transaction against what the user was shown", async () => {
    const t = setup(APPROVE_ALL);
    await t.service.order({ ...swap, taker: TAKER });
    const [bytes, expected, feeCap] = t.verifier.verify.mock.calls[0];
    expect(bytes).toEqual(UNSIGNED);
    expect(expected).toEqual({ taker: TAKER, inputMint: jupiterOrder.inputMint, outputMint: AAPLX.mint, inAmount: BigInt(100_000_000), minOutAmount: BigInt(jupiterOrder.otherAmountThreshold) });
    expect(feeCap).toBe(5_000_000);
  });

  it("sends the warnings for the order it issued, not for an earlier quote", async () => {
    const t = setup(APPROVE_ALL);
    const costs = (w: readonly string[]) => w.filter((x) => /cost about|less than shown/.test(x));
    // The background quote is cheap. The order issued afterwards is not.
    vi.mocked(t.jupiter.order).mockResolvedValueOnce({ ...jupiterOrder, requestId: "quote", transaction: null });
    expect(await t.service.quote(swap)).toMatchObject({ ok: true, order: { requestId: "quote" } });
    const outAmount = jupiterOrder.outAmount;
    vi.mocked(t.jupiter.order).mockResolvedValueOnce({
      ...jupiterOrder,
      requestId: "costly",
      slippageBps: 80,
      otherAmountThreshold: ((BigInt(outAmount) * BigInt(9_920)) / BigInt(10_000)).toString(),
      outUsdValue: (jupiterOrder.inUsdValue as number) * 0.98,
      transaction: bytesToBase64(UNSIGNED),
    });
    const issued = readIssuedOrder(JSON.parse(JSON.stringify(await t.service.order({ ...swap, taker: TAKER }))))!;
    expect(issued.order.requestId).toBe("costly");
    expect(costs(issued.warnings)).toEqual(["Fees and price differences cost about 2.0% on this order.", "You could receive up to 0.80% less than shown before the swap cancels."]);
    // The next order, at the usual price, carries neither.
    const next = readIssuedOrder(JSON.parse(JSON.stringify(await t.service.order({ ...swap, taker: TAKER }))))!;
    expect(costs(next.warnings)).toEqual([]);
  });

  it("refuses an order outside the limits, even though G1-G4 pass", async () => {
    const t = setup(APPROVE_ALL);
    vi.mocked(t.jupiter.order).mockResolvedValueOnce({ ...jupiterOrder, slippageBps: 300, transaction: bytesToBase64(UNSIGNED) });
    expect(await t.service.order({ ...swap, taker: TAKER })).toMatchObject({ status: 403, message: "The live order did not pass its checks." });
    expect(t.store.save).not.toHaveBeenCalled();
  });

  it("issues nothing without a working order store: there is no fallback", async () => {
    const none = setup(APPROVE_ALL, { orderStore: null });
    expect(await none.service.order({ ...swap, taker: TAKER })).toMatchObject({ ok: false, status: 503, error: "order-store-unavailable" });
    expect(none.jupiter.order).not.toHaveBeenCalled();
    const broken = setup(APPROVE_ALL);
    vi.mocked(broken.store.save).mockRejectedValueOnce(new Error("down"));
    const r = await broken.service.order({ ...swap, taker: TAKER });
    expect(r).toMatchObject({ ok: false, status: 503 });
    expect(JSON.stringify(r)).not.toContain(bytesToBase64(UNSIGNED));
  });

  it("never offers a transaction it cannot read or that is for another signer", async () => {
    const versionOne = UNSIGNED.slice();
    versionOne[0] = 0x81;
    for (const tx of [versionOne, unsignedTransaction([testWallet()]), Uint8Array.of(1, 2, 3)]) {
      const t = setup(APPROVE_ALL);
      vi.mocked(t.jupiter.order).mockResolvedValueOnce({ ...jupiterOrder, transaction: bytesToBase64(tx) });
      expect(await t.service.order({ ...swap, taker: TAKER })).toMatchObject({ ok: false, status: 422, error: "order-not-buildable" });
      expect(t.store.save).not.toHaveBeenCalled();
    }
  });
});

describe("trade service: execute (test-only approve-all policy)", () => {
  it("submits an issued order once and refuses replays, unknown orders and another product", async () => {
    const t = setup({ ...APPROVE_ALL, release: { enabled: true, productIds: [AAPLX.id, "apple-ondo-aaplon"] } });
    const body = await issue(t);
    expect(await t.service.execute({ ...body, productId: "apple-ondo-aaplon" })).toMatchObject({ error: "unknown-order" });
    expect(await t.service.execute(body)).toMatchObject({ ok: true, outcome: { status: "success" } });
    expect(await t.service.execute(body)).toMatchObject({ ok: false, status: 409, error: "already-submitted" });
    expect(await t.service.execute({ ...body, requestId: "never-issued" })).toMatchObject({ ok: false, error: "unknown-order" });
    expect(t.jupiter.execute).toHaveBeenCalledTimes(1);
  });

  it("submits once when the same order arrives many times at the same moment", async () => {
    const t = setup(APPROVE_ALL);
    const body = await issue(t);
    const results = await Promise.all(Array.from({ length: 8 }, () => t.service.execute(body)));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(t.jupiter.execute).toHaveBeenCalledTimes(1);
  });

  it("refuses expired orders, including ones that expire while the checks run", async () => {
    const t = setup(APPROVE_ALL);
    const body = await issue(t);
    t.advance(30_000);
    expect(await t.service.execute(body)).toMatchObject({ status: 410, error: "order-expired" });

    const u = setup(APPROVE_ALL);
    const slow = await issue(u);
    vi.mocked(u.reader.readWallet).mockImplementationOnce(async () => {
      u.advance(31_000);
      return { solLamports: "1", usdc: { totalRaw: "0", account: { state: "none" } }, product: { totalRaw: "0", account: { state: "none" } }, readAt: "x" };
    });
    expect(await u.service.execute(slow)).toMatchObject({ status: 410 });

    const v = setup(APPROVE_ALL);
    vi.mocked(v.jupiter.order).mockResolvedValueOnce({ ...jupiterOrder, requestId: "r", transaction: bytesToBase64(UNSIGNED), expireAt: new Date(NOW + 5_000).toISOString() });
    const short = await issue(v);
    v.advance(6_000);
    expect(await v.service.execute(short)).toMatchObject({ status: 410 });
    for (const x of [t, u, v]) expect(x.jupiter.execute).not.toHaveBeenCalled();
  });

  it("refuses any transaction other than the one reviewed, even when correctly signed", async () => {
    const t = setup(APPROVE_ALL);
    const body = await issue(t);
    const other = signTransactionWith(unsignedTransaction([WALLET], [1, 2, 4]), WALLET);
    expect(await t.service.execute({ ...body, signedTransaction: bytesToBase64(other) })).toMatchObject({ status: 400, error: "transaction-mismatch" });
    expect(await t.service.execute({ ...body, signedTransaction: "AQID" })).toMatchObject({ status: 400, error: "invalid-transaction" });
    expect(await t.service.execute({ ...body, signedTransaction: "%%%" })).toMatchObject({ status: 400, error: "invalid-transaction" });
    expect(t.jupiter.execute).not.toHaveBeenCalled();
    expect(await t.service.execute(body)).toMatchObject({ ok: true }); // a refused attempt does not use up the order
  });

  it("refuses a missing signature or one from another key", async () => {
    const t = setup(APPROVE_ALL);
    const body = await issue(t);
    for (const tx of [UNSIGNED, signTransactionWith(UNSIGNED, testWallet())]) {
      expect(await t.service.execute({ ...body, signedTransaction: bytesToBase64(tx) })).toMatchObject({ status: 400, error: "unsigned-transaction" });
    }
    expect(t.jupiter.execute).not.toHaveBeenCalled();
  });

  it("accepts the wallet's signature when another party pays the fee and has not signed yet", async () => {
    const t = setup(APPROVE_ALL);
    const unsigned = unsignedTransaction([testWallet(), WALLET]);
    vi.mocked(t.jupiter.order).mockResolvedValueOnce({ ...jupiterOrder, requestId: "gasless", transaction: bytesToBase64(unsigned) });
    const body = await issue(t);
    expect(await t.service.execute({ ...body, signedTransaction: bytesToBase64(signTransactionWith(unsigned, WALLET, 1)) })).toMatchObject({ ok: true });
  });

  it("re-runs all six checks and refuses when anything changed since review", async () => {
    const changes: ((t: ReturnType<typeof setup>) => void)[] = [
      (t) => vi.mocked(t.reader.readTokenState).mockResolvedValueOnce({ ...tokenState, freezeAuthority: "Changed" }),
      (t) => vi.mocked(t.reader.readTokenState).mockRejectedValueOnce(new Error("down")),
      (t) => vi.mocked(t.reader.readWallet).mockResolvedValueOnce({ solLamports: "1", usdc: { totalRaw: "0", account: { state: "none" } }, product: { totalRaw: "0", account: { state: "exists", frozen: true } }, readAt: "x" }),
      (t) => t.eligibility.check.mockResolvedValueOnce({ state: "decided", decision: decision({ wallet: TAKER, outcome: "ineligible" }) }),
      (t) => {
        const entry = t.orders.get("request-1")!;
        t.orders.set("request-1", { ...entry, order: { ...entry.order, slippageBps: 300 } });
      },
    ];
    for (const change of changes) {
      const t = setup(APPROVE_ALL);
      const body = await issue(t);
      change(t);
      expect(await t.service.execute(body)).toMatchObject({ ok: false, status: 403, error: "purchase-blocked" });
      expect(t.store.claim).not.toHaveBeenCalled();
      expect(t.jupiter.execute).not.toHaveBeenCalled();
    }
  });

  it("checks the signed transaction again, and a refusal does not use up the order", async () => {
    const t = setup(APPROVE_ALL);
    const body = await issue(t);
    t.verifier.verify.mockResolvedValueOnce({ state: "rejected", problems: ["The order would deliver less than the minimum shown."] });
    expect(await t.service.execute(body)).toMatchObject({ status: 422, error: "transaction-rejected", message: expect.stringMatching(/Nothing was sent/) });
    t.verifier.verify.mockResolvedValueOnce({ state: "unavailable" });
    expect(await t.service.execute(body)).toMatchObject({ status: 503, error: "transaction-unchecked" });
    expect(t.store.claim).not.toHaveBeenCalled();
    expect(t.jupiter.execute).not.toHaveBeenCalled();
    expect(await t.service.execute(body)).toMatchObject({ ok: true });
  });

  it("stops at once when the product is taken off the release list after an order was issued", async () => {
    const t = setup(APPROVE_ALL);
    const body = await issue(t);
    const off = setup({ ...APPROVE_ALL, release: { enabled: false, productIds: [AAPLX.id] } }, { orderStore: t.store });
    expect(await off.service.execute(body)).toMatchObject({ status: 403, error: "purchases-off" });
    expect(off.jupiter.execute).not.toHaveBeenCalled();
  });

  it("submits nothing when the store cannot find or claim the order", async () => {
    for (const method of ["get", "claim"] as const) {
      const t = setup(APPROVE_ALL);
      const body = await issue(t);
      vi.mocked(t.store[method]).mockRejectedValueOnce(new Error("down"));
      expect(await t.service.execute(body), method).toMatchObject({ ok: false, status: 503 });
      expect(t.jupiter.execute).not.toHaveBeenCalled();
    }
    const t = setup(APPROVE_ALL, { orderStore: null });
    expect(await t.service.execute({ productId: AAPLX.id, requestId: "r", signedTransaction: bytesToBase64(SIGNED) })).toMatchObject({ status: 503 });
  });

  it("reports an unknown outcome unless Jupiter clearly refused, and never sends again", async () => {
    for (const kind of ["timeout", "network", "server", "malformed"] as const) {
      const t = setup(APPROVE_ALL);
      const body = await issue(t);
      vi.mocked(t.jupiter.execute).mockRejectedValueOnce(new JupiterError(kind, "x"));
      expect(await t.service.execute(body), kind).toMatchObject({ ok: false, status: 504, error: "outcome-unknown" });
      expect(await t.service.execute(body)).toMatchObject({ error: "already-submitted" });
      expect(t.jupiter.execute).toHaveBeenCalledTimes(1);
    }
    const t = setup(APPROVE_ALL);
    const body = await issue(t);
    vi.mocked(t.jupiter.execute).mockRejectedValueOnce(new JupiterError("rejected", "x"));
    expect(await t.service.execute(body)).toMatchObject({ status: 422 });
  });

  it("submits exactly the bytes the wallet signed", async () => {
    const t = setup(APPROVE_ALL);
    const body = await issue(t);
    await t.service.execute(body);
    const [sent, requestId] = vi.mocked(t.jupiter.execute).mock.calls[0];
    expect(base64ToBytes(sent)).toEqual(SIGNED);
    expect(requestId).toBe("request-1");
  });
});

describe("trade service: the real transaction check (simulated RPC)", () => {
  const usdc = { ...swap, input: "usdc", amount: "4900000" };
  const order = { ...jupiterOrder, inputMint: USDC_MINT, inAmount: "4900000", route: [{ label: "Test", inputMint: USDC_MINT, outputMint: AAPLX.mint, percent: 100 }] };
  const expected = { taker: TAKER, inputMint: USDC_MINT, outputMint: AAPLX.mint, inAmount: BigInt(4_900_000), minOutAmount: BigInt(order.otherAmountThreshold) };
  async function run(tx: Uint8Array, change: (w: World) => void = () => {}) {
    const world = goodOutcome(expected);
    change(world);
    const t = setup(APPROVE_ALL, { verifier: createTransactionVerifier(fakeRpc(world).rpc) });
    vi.mocked(t.jupiter.order).mockResolvedValueOnce({ ...order, requestId: "r1", transaction: bytesToBase64(tx) });
    return { t, world, result: await t.service.order({ ...usdc, taker: TAKER }) };
  }

  it("issues and submits a normal order", async () => {
    const tx = buildTransaction(TAKER, usualSwap(TAKER, AAPLX.mint));
    const { t, result } = await run(tx);
    expect(result).toMatchObject({ ok: true });
    expect(await t.service.execute({ productId: AAPLX.id, requestId: "r1", signedTransaction: bytesToBase64(signTransactionWith(tx, WALLET)) })).toMatchObject({ ok: true });
  });

  it("refuses an added instruction and a changed recipient", async () => {
    const added = await run(buildTransaction(TAKER, [...usualSwap(TAKER, AAPLX.mint), solTransfer(TAKER, STRANGER, BigInt(1))]));
    expect(added.result).toMatchObject({ status: 422, error: "transaction-rejected" });
    const redirected = await run(buildTransaction(TAKER, usualSwap(TAKER, AAPLX.mint)), (w) => {
      w.after[2] = tokenAccount(TAKER_PRODUCT, { mint: AAPLX.mint, owner: addressOf(99), amount: expected.minOutAmount });
    });
    expect(redirected.result).toMatchObject({ status: 422, error: "transaction-rejected" });
    for (const { t } of [added, redirected]) expect(t.store.save).not.toHaveBeenCalled();
  });

  it("refuses to submit when the outcome changed after the order was issued", async () => {
    const tx = buildTransaction(TAKER, usualSwap(TAKER, AAPLX.mint));
    const { t, world } = await run(tx);
    world.after[2] = tokenAccount(TAKER_PRODUCT, { mint: AAPLX.mint, owner: TAKER, amount: BigInt(1) });
    expect(await t.service.execute({ productId: AAPLX.id, requestId: "r1", signedTransaction: bytesToBase64(signTransactionWith(tx, WALLET)) })).toMatchObject({ status: 422 });
    expect(t.jupiter.execute).not.toHaveBeenCalled();
  });
});

describe("trade service: wallet and signature reads", () => {
  it("validates addresses and signatures", async () => {
    const { service } = setup();
    expect(await service.wallet({ owner: "x", productId: AAPLX.id })).toMatchObject({ ok: false, error: "invalid-owner" });
    expect(await service.wallet({ owner: TAKER, productId: AAPLX.id })).toMatchObject({ ok: true, solLamports: "2000000000" });
    expect(await service.signature({ signature: "short" })).toMatchObject({ ok: false, error: "invalid-signature" });
    expect(await service.signature({ signature: SIGNATURE })).toMatchObject({ ok: true, state: "confirmed" });
  });
});
