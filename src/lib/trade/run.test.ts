import { describe, expect, it, vi } from "vitest";
import { base58Encode, bytesToBase64 } from "./bytes";
import type { FlowAction } from "./flow";
import { parseJupiterOrder } from "./jupiter";
import { runApprovedSwap, type RunDeps } from "./run";
import { JUP_QUOTE_SOL_AAPLX } from "./test-fixtures";

// Test-only transaction bytes: 1 signature slot + 64 bytes + a short message. Not a real transaction.
const UNSIGNED = new Uint8Array(1 + 64 + 8);
UNSIGNED[0] = 1;
const SIGNED = UNSIGNED.slice();
SIGNED.fill(9, 1, 65);
const SIG = base58Encode(SIGNED.subarray(1, 65));
const order = { ...parseJupiterOrder(JUP_QUOTE_SOL_AAPLX), transaction: bytesToBase64(UNSIGNED) };

function deps(overrides: Partial<RunDeps> = {}) {
  const actions: FlowAction[] = [];
  const d: RunDeps = {
    productId: "apple-xstocks-aaplx",
    order,
    expected: { inputMint: order.inputMint, outputMint: order.outputMint, inAmount: order.inAmount },
    sign: vi.fn(async () => ({ ok: true as const, signed: SIGNED })),
    execute: vi.fn(async () => ({ status: 200, body: { ok: true, outcome: { status: "success", signature: SIG, totalOutputAmount: "1746150" } } })),
    status: vi.fn(async () => ({ status: 200, body: { ok: true, state: "confirmed", slot: 1 } })),
    dispatch: (a) => actions.push(a),
    sleep: async () => {},
    maxPolls: 3,
    ...overrides,
  };
  return { d, actions, types: () => actions.map((a) => a.type) };
}

describe("runApprovedSwap", () => {
  it("signs, submits through /execute and confirms independently", async () => {
    const t = deps();
    await runApprovedSwap(t.d);
    expect(t.types()).toEqual(["signed", "execute-success", "confirmed"]);
    expect(t.actions[0]).toEqual({ type: "signed", signature: SIG });
    expect(t.d.execute).toHaveBeenCalledWith({ productId: "apple-xstocks-aaplx", requestId: order.requestId, signedTransaction: bytesToBase64(SIGNED) });
    expect(t.d.sign).toHaveBeenCalledTimes(1);
    expect(t.d.execute).toHaveBeenCalledTimes(1);
  });

  it("stops at a wallet rejection without submitting", async () => {
    const t = deps({ sign: async () => ({ ok: false, kind: "rejected", message: "no" }) });
    await runApprovedSwap(t.d);
    expect(t.types()).toEqual(["sign-rejected"]);
    expect(t.d.execute).not.toHaveBeenCalled();
  });

  it("reports a signing failure without submitting", async () => {
    const t = deps({ sign: async () => ({ ok: false, kind: "failed", message: "Wallet crashed" }) });
    await runApprovedSwap(t.d);
    expect(t.actions).toEqual([{ type: "sign-failed", message: "Wallet crashed" }]);
    expect(t.d.execute).not.toHaveBeenCalled();
  });

  it("reports Jupiter's failure with the signature", async () => {
    const t = deps({ execute: async () => ({ status: 200, body: { ok: true, outcome: { status: "failed", signature: SIG, message: "The transaction did not land on Solana." } } }) });
    await runApprovedSwap(t.d);
    expect(t.actions.at(-1)).toEqual({ type: "execute-failed", message: "The transaction did not land on Solana.", signature: SIG });
  });

  it("reports a server refusal (e.g. checks no longer pass)", async () => {
    const t = deps({ execute: async () => ({ status: 403, body: { ok: false, error: "purchase-blocked", message: "Purchase checks no longer pass." } }) });
    await runApprovedSwap(t.d);
    expect(t.actions.at(-1)).toEqual({ type: "execute-failed", message: "Purchase checks no longer pass.", signature: null });
  });

  it("treats a timeout or dropped connection as unknown, never as failed or confirmed", async () => {
    const timeout = deps({ execute: async () => ({ status: 504, body: { ok: false, error: "outcome-unknown", message: "Sent, result unknown." } }) });
    await runApprovedSwap(timeout.d);
    expect(timeout.types()).toEqual(["signed", "execute-unknown"]);
    const dropped = deps({ execute: async () => Promise.reject(new Error("network")) });
    await runApprovedSwap(dropped.d);
    expect(dropped.types()).toEqual(["signed", "execute-unknown"]);
  });

  it("does not call it confirmed until the network does", async () => {
    const pending = deps({ status: vi.fn(async () => ({ status: 200, body: { ok: true, state: "processed", slot: 1 } })) });
    await runApprovedSwap(pending.d);
    expect(pending.types()).toEqual(["signed", "execute-success", "confirm-unknown"]);
    expect(pending.d.status).toHaveBeenCalledTimes(3);

    const failedOnchain = deps({ status: async () => ({ status: 200, body: { ok: true, state: "failed", slot: 1 } }) });
    await runApprovedSwap(failedOnchain.d);
    expect(failedOnchain.types().at(-1)).toBe("confirm-failed");
  });

  it("never asks the wallet to sign an order that does not match the request (amount, input or output)", async () => {
    for (const expected of [
      { inputMint: order.inputMint, outputMint: order.outputMint, inAmount: "1" },
      { inputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", outputMint: order.outputMint, inAmount: order.inAmount },
      { inputMint: order.inputMint, outputMint: "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo", inAmount: order.inAmount },
    ]) {
      const t = deps({ expected });
      await runApprovedSwap(t.d);
      expect(t.actions).toEqual([{ type: "sign-failed", message: "The order does not match what you asked for. Nothing was signed." }]);
      expect(t.d.sign).not.toHaveBeenCalled();
      expect(t.d.execute).not.toHaveBeenCalled();
    }
  });

  it("refuses an order without a transaction", async () => {
    const t = deps({ order: { ...order, transaction: null } });
    await runApprovedSwap(t.d);
    expect(t.types()).toEqual(["sign-failed"]);
    expect(t.d.sign).not.toHaveBeenCalled();
  });

  it("does not submit when the wallet returns a different transaction than the one reviewed", async () => {
    const changed = SIGNED.slice();
    changed[changed.length - 1] ^= 1;
    for (const signed of [changed, SIGNED.slice(0, 40), new Uint8Array()]) {
      const t = deps({ sign: async () => ({ ok: true, signed }) });
      await runApprovedSwap(t.d);
      expect(t.actions).toEqual([{ type: "sign-failed", message: "Your wallet changed the transaction you reviewed, so it was not sent." }]);
      expect(t.d.execute).not.toHaveBeenCalled();
    }
  });

  it("treats an unexplained server error after signing as unknown, and our own refusal as not sent", async () => {
    const crash = deps({ execute: async () => ({ status: 500, body: null }) });
    await runApprovedSwap(crash.d);
    expect(crash.types()).toEqual(["signed", "execute-unknown"]);
    const refused = deps({ execute: async () => ({ status: 503, body: { ok: false, error: "order-store-unavailable", message: "Nothing was sent." } }) });
    await runApprovedSwap(refused.d);
    expect(refused.types()).toEqual(["signed", "execute-failed"]);
  });
});
