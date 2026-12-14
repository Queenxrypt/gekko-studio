import { describe, expect, it } from "vitest";
import { readBlockedChecks, readIssuedOrder, readQuoteResponse, readWalletResponse } from "./client-api";
import { evaluateGate } from "./gate";
import { parseJupiterOrder } from "./jupiter";
import { PASSING } from "./purchase-test-fixtures";
import { JUP_QUOTE_SOL_AAPLX, RPC_AAPLX_WITH_CLOCK } from "./test-fixtures";
import { parseTokenState } from "./token-state";

const order = parseJupiterOrder(JUP_QUOTE_SOL_AAPLX);
const tokenState = parseTokenState("XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", RPC_AAPLX_WITH_CLOCK, "2026-12-10T12:00:00Z");
const roundTrip = <T,>(v: T): unknown => JSON.parse(JSON.stringify(v));

describe("readQuoteResponse", () => {
  it("accepts the server's quote JSON", () => {
    const r = readQuoteResponse(roundTrip({ ok: true, order, receivedAt: "x", tokenState, tokenStateError: null }));
    expect(r?.order.outAmount).toBe("1739536");
    expect(r?.tokenState?.multiplier).toBe("1.0038023030588032");
  });

  it("rejects a quote that carries a transaction, or malformed amounts", () => {
    expect(readQuoteResponse(roundTrip({ ok: true, order: { ...order, transaction: "AQID" }, receivedAt: "x", tokenState: null }))).toBeNull();
    expect(readQuoteResponse(roundTrip({ ok: true, order: { ...order, outAmount: 5 }, receivedAt: "x", tokenState: null }))).toBeNull();
    expect(readQuoteResponse(roundTrip({ ok: true, order, receivedAt: "x", tokenState: { ...tokenState, multiplier: "abc" } }))).toBeNull();
    expect(readQuoteResponse({ ok: false })).toBeNull();
  });
});

describe("readWalletResponse", () => {
  it("reads balances and the product account state", () => {
    const w = readWalletResponse({ ok: true, solLamports: "1500000000", usdc: { totalRaw: "2500000", account: { state: "exists", frozen: false } }, product: { totalRaw: "0", account: { state: "none" } }, readAt: "t" });
    expect(w).toEqual({ solLamports: "1500000000", usdcRaw: "2500000", productRaw: "0", productAccount: { state: "none" }, readAt: "t" });
    expect(readWalletResponse({ ok: true, solLamports: 1.5, usdc: {}, product: {}, readAt: "t" })).toBeNull();
  });
});

describe("readIssuedOrder", () => {
  const gate = evaluateGate(PASSING);
  const body = { ok: true, order: { ...order, transaction: "AQID" }, receivedAt: "x", gate };

  it("returns the order with the server's warnings about it, once each", () => {
    const issued = readIssuedOrder(roundTrip(body))!;
    expect(issued.order).toMatchObject({ requestId: order.requestId, transaction: "AQID" });
    expect(issued.warnings).toContain("The issuer can move or destroy tokens in any wallet.");
    expect(issued.warnings).toEqual([...new Set(gate.checks.flatMap((c) => c.warnings))]);
  });

  it("gives no order at all when its warnings are missing or the checks did not allow it", () => {
    const bad: unknown[] = [
      { ...body, gate: undefined },
      { ...body, gate: { ...gate, checks: [] } },
      { ...body, gate: { ...gate, purchaseAllowed: false } },
      { ...body, gate: { ...gate, checks: gate.checks.map((c) => ({ ...c, warnings: undefined })) } },
      { ...body, gate: { ...gate, checks: gate.checks.map((c) => ({ ...c, warnings: [1] })) } },
      { ...body, order: null },
      { ...body, ok: false },
    ];
    for (const b of bad) expect(readIssuedOrder(roundTrip(b))).toBeNull();
  });
});

describe("readBlockedChecks", () => {
  it("reads the server's refusal", () => {
    const checks = readBlockedChecks({ ok: false, error: "purchase-blocked", gate: { checks: [{ id: "G4", name: "n", outcome: "unresolved", summary: "s", cause: "gekko" }] } });
    expect(checks).toEqual([{ id: "G4", name: "n", outcome: "unresolved", summary: "s", cause: "gekko", warnings: [], evidence: [] }]);
    expect(readBlockedChecks({ error: "other" })).toBeNull();
  });
});
