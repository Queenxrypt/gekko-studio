import { base64ToBytes, bytesToBase64, firstSignature } from "./bytes";
import type { FlowAction } from "./flow";
import type { JupiterOrder } from "./jupiter";
import { sameBytes, splitTransaction } from "./transaction";

/**
 * The side-effect sequence after the user explicitly approved the reviewed
 * order: wallet signature, submission through the server's /execute route,
 * then an independent onchain status check. Dependencies are injected so
 * every outcome is unit-tested without a wallet or network.
 *
 * Callers must only invoke this after flowReducer accepted an "approve"
 * action (state "signing"); the reducer ignores every later duplicate.
 */

export type SignOutcome = { ok: true; signed: Uint8Array } | { ok: false; kind: "rejected" | "failed"; message: string };

export interface RunDeps {
  productId: string;
  order: JupiterOrder;
  /** What the user asked for. The order must match exactly or nothing is signed. */
  expected: { inputMint: string; outputMint: string; inAmount: string };
  sign(transaction: Uint8Array): Promise<SignOutcome>;
  /** POST /api/trade/execute. Resolves with status and parsed JSON body. */
  execute(body: { productId: string; requestId: string; signedTransaction: string }): Promise<{ status: number; body: unknown }>;
  /** GET /api/trade/signature. */
  status(signature: string): Promise<{ status: number; body: unknown }>;
  dispatch(action: FlowAction): void;
  sleep(ms: number): Promise<void>;
  pollIntervalMs?: number;
  maxPolls?: number;
}

type Rec = Record<string, unknown>;
const asRec = (v: unknown): Rec => (typeof v === "object" && v !== null ? (v as Rec) : {});
const text = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);

export async function runApprovedSwap(deps: RunDeps): Promise<void> {
  const { order, dispatch } = deps;
  if (!order.transaction) {
    dispatch({ type: "sign-failed", message: "There is no transaction to sign." });
    return;
  }
  const e = deps.expected;
  if (order.inputMint !== e.inputMint || order.outputMint !== e.outputMint || order.inAmount !== e.inAmount) {
    dispatch({ type: "sign-failed", message: "The order does not match what you asked for. Nothing was signed." });
    return;
  }

  let unsigned: Uint8Array;
  try {
    unsigned = base64ToBytes(order.transaction);
  } catch {
    dispatch({ type: "sign-failed", message: "The order’s transaction could not be read." });
    return;
  }

  const signedResult = await deps.sign(unsigned);
  if (!signedResult.ok) {
    dispatch(signedResult.kind === "rejected" ? { type: "sign-rejected" } : { type: "sign-failed", message: signedResult.message });
    return;
  }
  // The wallet must return the same transaction it was given, with only signatures added.
  let unchanged = false;
  try {
    unchanged = sameBytes(splitTransaction(unsigned).message, splitTransaction(signedResult.signed).message);
  } catch {
    // Unreadable: treated as changed.
  }
  if (!unchanged) {
    dispatch({ type: "sign-failed", message: "Your wallet changed the transaction you reviewed, so it was not sent." });
    return;
  }
  const signature = firstSignature(signedResult.signed);
  dispatch({ type: "signed", signature });

  let executed: { status: number; body: unknown };
  try {
    executed = await deps.execute({
      productId: deps.productId,
      requestId: order.requestId,
      signedTransaction: bytesToBase64(signedResult.signed),
    });
  } catch {
    dispatch({ type: "execute-unknown", message: "The connection dropped after sending. The swap may or may not have gone through." });
    return;
  }

  const body = asRec(executed.body);
  // A server error without one of our own refusals proves nothing about whether the swap was sent.
  if (executed.status === 504 || body.error === "outcome-unknown" || (executed.status >= 500 && body.ok !== false)) {
    dispatch({ type: "execute-unknown", message: text(body.message) ?? "The result of the swap is not known yet." });
    return;
  }
  if (executed.status !== 200 || body.ok !== true) {
    dispatch({ type: "execute-failed", message: text(body.message) ?? "The swap could not be submitted.", signature: null });
    return;
  }
  const outcome = asRec(body.outcome);
  if (outcome.status !== "success") {
    dispatch({ type: "execute-failed", message: text(outcome.message) ?? "The swap failed.", signature: text(outcome.signature) });
    return;
  }
  const confirmedSignature = text(outcome.signature) ?? signature;
  if (!confirmedSignature) {
    dispatch({ type: "execute-unknown", message: "Jupiter reported success without a signature, so it could not be checked." });
    return;
  }
  dispatch({ type: "execute-success", signature: confirmedSignature, totalOutputAmount: text(outcome.totalOutputAmount) });

  // Independent check: do not call it confirmed until the network says so.
  const polls = deps.maxPolls ?? 15;
  for (let i = 0; i < polls; i++) {
    try {
      const res = await deps.status(confirmedSignature);
      const s = asRec(res.body);
      if (res.status === 200 && s.ok === true) {
        if (s.state === "confirmed" || s.state === "finalized") {
          dispatch({ type: "confirmed" });
          return;
        }
        if (s.state === "failed") {
          dispatch({ type: "confirm-failed", message: "The transaction landed but failed onchain. Nothing was swapped." });
          return;
        }
      }
    } catch {
      // Keep polling; the final state below is "unknown", never "failed".
    }
    await deps.sleep(deps.pollIntervalMs ?? 2_000);
  }
  dispatch({ type: "confirm-unknown", message: "Confirmation could not be checked yet. Look the signature up in the explorer." });
}
