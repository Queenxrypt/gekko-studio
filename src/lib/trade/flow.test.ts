import { describe, expect, it } from "vitest";
import { flowReducer, INITIAL_FLOW, isBusy, type FlowState } from "./flow";
import { parseJupiterOrder } from "./jupiter";
import { ORDER_TTL_MS } from "./swap-input";
import { JUP_QUOTE_SOL_AAPLX } from "./test-fixtures";

const quoteOnly = parseJupiterOrder(JUP_QUOTE_SOL_AAPLX);
const order = { ...quoteOnly, transaction: "AQID" };
const T = 1_000_000;
const KEY = "apple-xstocks-aaplx|sol|100000000";
const WARNINGS = ["Fees and price differences cost about 2.4% on this order."];
const approve = (nowMs: number, inputKey: string | null = KEY, checksPassed = true) => ({ type: "approve" as const, nowMs, inputKey, checksPassed });

function reviewState(): FlowState {
  const ordering = flowReducer(INITIAL_FLOW, { type: "request-order" });
  return flowReducer(ordering, { type: "order-received", order, atMs: T, inputKey: KEY, warnings: WARNINGS });
}

describe("flowReducer", () => {
  it("reaches review only through a fresh order with a transaction", () => {
    expect(reviewState()).toMatchObject({ step: "review" });
    const ordering = flowReducer(INITIAL_FLOW, { type: "request-order" });
    expect(flowReducer(ordering, { type: "order-received", order: quoteOnly, atMs: T, inputKey: KEY, warnings: WARNINGS })).toMatchObject({ step: "failed" });
    // A late order response without a pending request is ignored.
    expect(flowReducer(INITIAL_FLOW, { type: "order-received", order, atMs: T, inputKey: KEY, warnings: WARNINGS })).toBe(INITIAL_FLOW);
  });

  it("keeps the order's own warnings for as long as that order is under review", () => {
    const review = reviewState();
    expect(review).toMatchObject({ step: "review", order: { requestId: order.requestId }, warnings: WARNINGS });
    // Neither a late response nor the clock can replace them.
    expect(flowReducer(review, { type: "order-received", order, atMs: T + 1, inputKey: KEY, warnings: [] })).toBe(review);
    expect(flowReducer(review, { type: "expire", nowMs: T + 5 })).toBe(review);
  });

  it("never signs straight from a quote: approval is accepted only on the review step", () => {
    expect(flowReducer(INITIAL_FLOW, approve(T))).toBe(INITIAL_FLOW);
    const ordering = flowReducer(INITIAL_FLOW, { type: "request-order" });
    expect(flowReducer(ordering, approve(T))).toBe(ordering);
    expect(flowReducer(reviewState(), approve(T + 1))).toMatchObject({ step: "signing" });
  });

  it("refuses approval, before any signature, when the inputs changed after the order", () => {
    const changed = flowReducer(reviewState(), approve(T + 1, "apple-xstocks-aaplx|sol|200000000"));
    expect(changed).toMatchObject({ step: "failed", signature: null });
    expect(changed.step === "failed" && changed.message).toMatch(/changed after this order was prepared/);
    expect(flowReducer(reviewState(), approve(T + 1, "apple-xstocks-aaplx|usdc|100000000")).step).toBe("failed");
    expect(flowReducer(reviewState(), approve(T + 1, null)).step).toBe("failed");
  });

  it("refuses approval when the purchase checks no longer pass", () => {
    const r = flowReducer(reviewState(), approve(T + 1, KEY, false));
    expect(r).toMatchObject({ step: "failed", message: "The purchase checks no longer pass. Nothing was signed." });
  });

  it("prevents duplicate submission: a second approve or order request is ignored while busy", () => {
    const signing = flowReducer(reviewState(), approve(T + 1));
    expect(isBusy(signing)).toBe(true);
    expect(flowReducer(signing, approve(T + 2))).toBe(signing);
    expect(flowReducer(signing, { type: "request-order" })).toBe(signing);
    expect(flowReducer(signing, { type: "reset" })).toBe(signing);
    const submitting = flowReducer(signing, { type: "signed", signature: "sig" });
    expect(flowReducer(submitting, approve(T + 3))).toBe(submitting);
  });

  it("expires an order that was not approved in time", () => {
    expect(flowReducer(reviewState(), approve(T + ORDER_TTL_MS))).toEqual({ step: "expired" });
    expect(flowReducer(reviewState(), { type: "expire", nowMs: T + ORDER_TTL_MS + 1 })).toEqual({ step: "expired" });
    expect(flowReducer(reviewState(), { type: "expire", nowMs: T + 5 })).toMatchObject({ step: "review" });
  });

  it("walks the success path: signing, submitted, confirming, confirmed", () => {
    let s = flowReducer(reviewState(), approve(T + 1));
    s = flowReducer(s, { type: "signed", signature: "sig" });
    expect(s).toMatchObject({ step: "submitting", signature: "sig" });
    s = flowReducer(s, { type: "execute-success", signature: "sig", totalOutputAmount: "1746150" });
    expect(s).toMatchObject({ step: "confirming" });
    // Not confirmed until the network says so.
    expect(s.step).not.toBe("confirmed");
    s = flowReducer(s, { type: "confirmed" });
    expect(s).toMatchObject({ step: "confirmed", signature: "sig", totalOutputAmount: "1746150" });
    expect(flowReducer(s, { type: "request-order" })).toBe(s);
  });

  it("records rejection, failures and unknown outcomes distinctly", () => {
    const signing = flowReducer(reviewState(), approve(T + 1));
    expect(flowReducer(signing, { type: "sign-rejected" })).toEqual({ step: "rejected" });
    expect(flowReducer(signing, { type: "sign-failed", message: "x" })).toEqual({ step: "failed", message: "x", signature: null });
    const submitting = flowReducer(signing, { type: "signed", signature: "sig" });
    expect(flowReducer(submitting, { type: "execute-failed", message: "m", signature: null })).toEqual({ step: "failed", message: "m", signature: "sig" });
    expect(flowReducer(submitting, { type: "execute-unknown", message: "timeout" })).toEqual({ step: "unknown", message: "timeout", signature: "sig" });
    const confirming = flowReducer(submitting, { type: "execute-success", signature: "sig", totalOutputAmount: null });
    expect(flowReducer(confirming, { type: "confirm-failed", message: "err" })).toMatchObject({ step: "failed", signature: "sig" });
    expect(flowReducer(confirming, { type: "confirm-unknown", message: "?" })).toMatchObject({ step: "unknown" });
  });
});
