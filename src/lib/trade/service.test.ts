import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import type { AssetLiveView } from "@/lib/catalogue/live-types";
import { JupiterError, type JupiterClient } from "@/lib/jupiter/client";
import { RpcError, type SolanaReader } from "@/lib/solana/rpc";
import { base58Encode, bytesToBase64 } from "./bytes";
import { PURCHASE_POLICY, type PurchasePolicy } from "./gate";
import { parseJupiterOrder } from "./jupiter";
import { createTradeService } from "./service";
import { JUP_QUOTE_SOL_AAPLX, RPC_AAPLX_WITH_CLOCK } from "./test-fixtures";
import { parseTokenState } from "./token-state";

const AAPLX = TOKENISED_PRODUCTS.find((p) => p.id === "apple-xstocks-aaplx")!;
const TAKER = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"; // shape-valid address, test only
const NOW = Date.parse("2026-12-10T12:00:00Z");

const quoteOrder = parseJupiterOrder(JUP_QUOTE_SOL_AAPLX);
const SIGNED = new Uint8Array(1 + 64 + 8);
SIGNED[0] = 1;
SIGNED.fill(3, 1, 65);

const live: AssetLiveView = {
  state: "live",
  rwaId: "apple",
  fetchedAt: new Date(NOW).toISOString(),
  products: {
    [AAPLX.id]: {
      productId: AAPLX.id,
      check: { status: "matched", tokenId: "apple-xstock", tokenName: "Apple xStock", issuerId: "xstocks-ecosystem", issuerName: "xStocks", networkCount: 3 },
      market: { currentPrice: 280, priceChangePercentage24h: 0, marketCap: 1e8, totalVolume: 2_000_000, high24h: null, low24h: null, lastUpdated: null, providerStale: false },
      marketNote: null,
    },
  },
  unmappedSolanaTokens: [],
  marketFailure: null,
};

const APPROVE_ALL: PurchasePolicy = {
  ...PURCHASE_POLICY,
  approvedMappings: [AAPLX.id],
  eligibilityVerifiedFor: [AAPLX.id],
  approvedTokenBehaviours: ["freeze-authority", "permanent-delegate", "pausable"],
  marketQuality: { minVolume24hUsd: 1 },
  orderQuality: { maxPriceImpactPct: 1 },
};

function setup(policy?: PurchasePolicy) {
  let now = NOW;
  const reader: SolanaReader = {
    readTokenState: vi.fn(async () => parseTokenState(AAPLX.mint, RPC_AAPLX_WITH_CLOCK, new Date(now).toISOString())),
    readWallet: vi.fn(async () => ({
      solLamports: "2000000000",
      usdc: { totalRaw: "0", account: { state: "none" as const } },
      product: { totalRaw: "0", account: { state: "none" as const } },
      readAt: new Date(now).toISOString(),
    })),
    readSignatureStatus: vi.fn(async () => ({ state: "confirmed" as const, slot: 5 })),
  };
  const jupiter: JupiterClient = {
    order: vi.fn(async (req) => ({ ...quoteOrder, transaction: req.taker ? "AQID" : null })),
    execute: vi.fn(async () => ({ status: "success" as const, signature: base58Encode(SIGNED.subarray(1, 65)), slot: "9", totalInputAmount: null, totalOutputAmount: "1746150" })),
  };
  const service = createTradeService({ products: TOKENISED_PRODUCTS, reader, jupiter, getAssetLive: async () => live, now: () => now, policy });
  return { service, reader, jupiter, advance: (ms: number) => (now += ms) };
}

const swap = { productId: AAPLX.id, input: "sol", amount: "100000000" };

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
    const r = await service.quote(swap);
    expect(r).toMatchObject({ ok: true, tokenState: null, tokenStateError: "Solana network access is not configured on this server." });
  });
});

describe("trade service: order (shipped policy)", () => {
  it("refuses with the checks and never requests a transaction from Jupiter", async () => {
    const { service, jupiter } = setup();
    const r = await service.order({ ...swap, taker: TAKER });
    expect(r).toMatchObject({ ok: false, status: 403, error: "purchase-blocked" });
    expect(jupiter.order).not.toHaveBeenCalled();
    if (!r.ok && "gate" in r) expect(r.gate.checks.find((c) => c.id === "G4")?.outcome).toBe("unresolved");
  });

  it("requires a wallet address", async () => {
    const { service } = setup(APPROVE_ALL);
    expect(await service.order({ ...swap, taker: "not an address" })).toMatchObject({ ok: false, error: "invalid-taker" });
  });
});

describe("trade service: order and execute (test-only approve-all policy)", () => {
  it("returns a fresh order with a transaction once every check passes", async () => {
    const { service, jupiter } = setup(APPROVE_ALL);
    const r = await service.order({ ...swap, taker: TAKER });
    expect(r.ok).toBe(true);
    expect(jupiter.order).toHaveBeenCalledWith(expect.objectContaining({ taker: TAKER }));
  });

  it("executes an issued order once, and refuses duplicates, unknown and expired orders", async () => {
    const t = setup(APPROVE_ALL);
    const r = await t.service.order({ ...swap, taker: TAKER });
    if (!r.ok) throw new Error("order failed");
    const body = { productId: AAPLX.id, requestId: r.order.requestId, signedTransaction: bytesToBase64(SIGNED) };
    expect(await t.service.execute(body)).toMatchObject({ ok: true, outcome: { status: "success" } });
    expect(await t.service.execute(body)).toMatchObject({ ok: false, status: 409, error: "already-submitted" });
    expect(t.jupiter.execute).toHaveBeenCalledTimes(1);

    expect(await t.service.execute({ ...body, requestId: "never-issued" })).toMatchObject({ ok: false, error: "unknown-order" });

    const r2 = await t.service.order({ ...swap, taker: TAKER });
    if (!r2.ok) throw new Error("order failed");
    t.advance(31_000);
    expect(await t.service.execute({ ...body, requestId: r2.order.requestId })).toMatchObject({ ok: false, error: "order-expired" });
  });

  it("refuses unsigned transactions and re-runs the checks before submitting", async () => {
    const t = setup(APPROVE_ALL);
    const r = await t.service.order({ ...swap, taker: TAKER });
    if (!r.ok) throw new Error("order failed");
    const unsigned = new Uint8Array(1 + 64 + 8);
    unsigned[0] = 1;
    expect(await t.service.execute({ productId: AAPLX.id, requestId: r.order.requestId, signedTransaction: bytesToBase64(unsigned) })).toMatchObject({ error: "unsigned-transaction" });

    vi.mocked(t.reader.readWallet).mockResolvedValueOnce({
      solLamports: "1",
      usdc: { totalRaw: "0", account: { state: "none" } },
      product: { totalRaw: "0", account: { state: "exists", frozen: true } },
      readAt: new Date(NOW).toISOString(),
    });
    expect(await t.service.execute({ productId: AAPLX.id, requestId: r.order.requestId, signedTransaction: bytesToBase64(SIGNED) })).toMatchObject({ ok: false, status: 403 });
    expect(t.jupiter.execute).not.toHaveBeenCalled();
  });

  it("reports a timed-out execution as an unknown outcome", async () => {
    const t = setup(APPROVE_ALL);
    const r = await t.service.order({ ...swap, taker: TAKER });
    if (!r.ok) throw new Error("order failed");
    vi.mocked(t.jupiter.execute).mockRejectedValueOnce(new JupiterError("timeout", "x"));
    expect(await t.service.execute({ productId: AAPLX.id, requestId: r.order.requestId, signedTransaction: bytesToBase64(SIGNED) })).toMatchObject({ ok: false, status: 504, error: "outcome-unknown" });
  });
});

describe("trade service: wallet and signature reads", () => {
  it("validates addresses and signatures", async () => {
    const { service } = setup();
    expect(await service.wallet({ owner: "x", productId: AAPLX.id })).toMatchObject({ ok: false, error: "invalid-owner" });
    expect(await service.wallet({ owner: TAKER, productId: AAPLX.id })).toMatchObject({ ok: true, solLamports: "2000000000" });
    expect(await service.signature({ signature: "short" })).toMatchObject({ ok: false, error: "invalid-signature" });
    expect(await service.signature({ signature: base58Encode(SIGNED.subarray(1, 65)) })).toMatchObject({ ok: true, state: "confirmed" });
  });
});
