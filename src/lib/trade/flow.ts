import type { JupiterOrder } from "./jupiter";
import { freshness, ORDER_TTL_MS } from "./swap-input";

/**
 * The transaction flow after the purchase gate has passed:
 * fresh order -> review -> explicit approval -> wallet signature ->
 * Jupiter /execute -> onchain confirmation check.
 *
 * Pure reducer. Each action is accepted only from the step it belongs to,
 * so a second click, a late response or a background refresh can never move
 * the flow forward, and approval can only come from the review step.
 *
 * An order is tied to the inputs it was made for (`inputKey`: product,
 * input token and raw amount). Approval is refused, before any signature is
 * requested, if those inputs changed, the order expired, or the purchase
 * checks no longer pass at the moment of approval.
 */

export type FlowState =
  | { step: "idle" }
  | { step: "ordering" }
  /** `warnings` belong to this order: the server's checks of it produced them, and nothing later replaces them. */
  | { step: "review"; order: JupiterOrder; receivedAtMs: number; inputKey: string; warnings: readonly string[] }
  | { step: "signing"; order: JupiterOrder }
  | { step: "submitting"; order: JupiterOrder; signature: string | null }
  | { step: "confirming"; order: JupiterOrder; signature: string; totalOutputAmount: string | null }
  | { step: "confirmed"; order: JupiterOrder; signature: string; totalOutputAmount: string | null }
  | { step: "expired" }
  | { step: "rejected" }
  | { step: "failed"; message: string; signature: string | null }
  /** Submitted, but the result could not be determined (e.g. timeout). */
  | { step: "unknown"; message: string; signature: string | null };

export type FlowAction =
  | { type: "request-order" }
  | { type: "order-received"; order: JupiterOrder; atMs: number; inputKey: string; warnings: readonly string[] }
  | { type: "order-failed"; message: string }
  | { type: "approve"; nowMs: number; inputKey: string | null; checksPassed: boolean }
  | { type: "sign-rejected" }
  | { type: "sign-failed"; message: string }
  | { type: "signed"; signature: string | null }
  | { type: "execute-success"; signature: string; totalOutputAmount: string | null }
  | { type: "execute-failed"; message: string; signature: string | null }
  | { type: "execute-unknown"; message: string }
  | { type: "confirmed" }
  | { type: "confirm-failed"; message: string }
  | { type: "confirm-unknown"; message: string }
  | { type: "expire"; nowMs: number }
  | { type: "reset" };

export const INITIAL_FLOW: FlowState = { step: "idle" };

/** Steps during which nothing else may start (no new order, no second approval). */
export function isBusy(state: FlowState): boolean {
  return state.step === "ordering" || state.step === "signing" || state.step === "submitting" || state.step === "confirming";
}

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case "request-order":
      return isBusy(state) || state.step === "confirmed" ? state : { step: "ordering" };
    case "order-received":
      if (state.step !== "ordering") return state;
      if (!action.order.transaction) return { step: "failed", message: "Jupiter returned no transaction to sign.", signature: null };
      return { step: "review", order: action.order, receivedAtMs: action.atMs, inputKey: action.inputKey, warnings: action.warnings };
    case "order-failed":
      return state.step === "ordering" ? { step: "failed", message: action.message, signature: null } : state;
    case "approve":
      if (state.step !== "review") return state;
      if (freshness(state.receivedAtMs, action.nowMs, ORDER_TTL_MS, state.order.expireAt).state === "expired") {
        return { step: "expired" };
      }
      if (action.inputKey !== state.inputKey) {
        return { step: "failed", message: "The amount, token or product changed after this order was prepared. Nothing was signed. Get a fresh order.", signature: null };
      }
      if (!action.checksPassed) {
        return { step: "failed", message: "The purchase checks no longer pass. Nothing was signed.", signature: null };
      }
      return { step: "signing", order: state.order };
    case "sign-rejected":
      return state.step === "signing" ? { step: "rejected" } : state;
    case "sign-failed":
      return state.step === "signing" ? { step: "failed", message: action.message, signature: null } : state;
    case "signed":
      return state.step === "signing" ? { step: "submitting", order: state.order, signature: action.signature } : state;
    case "execute-success":
      return state.step === "submitting"
        ? { step: "confirming", order: state.order, signature: action.signature, totalOutputAmount: action.totalOutputAmount }
        : state;
    case "execute-failed":
      return state.step === "submitting"
        ? { step: "failed", message: action.message, signature: action.signature ?? state.signature }
        : state;
    case "execute-unknown":
      return state.step === "submitting" ? { step: "unknown", message: action.message, signature: state.signature } : state;
    case "confirmed":
      return state.step === "confirming"
        ? { step: "confirmed", order: state.order, signature: state.signature, totalOutputAmount: state.totalOutputAmount }
        : state;
    case "confirm-failed":
      return state.step === "confirming" ? { step: "failed", message: action.message, signature: state.signature } : state;
    case "confirm-unknown":
      return state.step === "confirming" ? { step: "unknown", message: action.message, signature: state.signature } : state;
    case "expire":
      if (state.step !== "review") return state;
      return freshness(state.receivedAtMs, action.nowMs, ORDER_TTL_MS, state.order.expireAt).state === "expired"
        ? { step: "expired" }
        : state;
    case "reset":
      return isBusy(state) ? state : INITIAL_FLOW;
  }
}
