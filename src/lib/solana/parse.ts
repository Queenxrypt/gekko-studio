import { isRawAmount } from "@/lib/trade/decimal";
import type { UserAccountState } from "@/lib/trade/gate";

/**
 * Validation of the Solana RPC responses Trade relies on (jsonParsed
 * encoding). Browser-safe: parsing only. Raw amounts stay as strings.
 */

export class RpcParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RpcParseError";
  }
}

type Rec = Record<string, unknown>;

function rec(value: unknown, what: string): Rec {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new RpcParseError(`${what} is not an object`);
  return value as Rec;
}

/** getBalance result: { context, value: lamports }. */
export function parseLamports(result: unknown): string {
  const value = rec(result, "getBalance result").value;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new RpcParseError("lamports invalid");
  return String(value);
}

export interface TokenAccountsSummary {
  /** Sum of raw amounts across the owner's accounts for the mint. */
  totalRaw: string;
  /** Account state for the gate: none, or exists (frozen if any account is frozen). */
  account: UserAccountState;
}

/** getTokenAccountsByOwner(owner, { mint }, { encoding: "jsonParsed" }) result. */
export function parseTokenAccounts(result: unknown, mint: string): TokenAccountsSummary {
  const value = rec(result, "token accounts result").value;
  if (!Array.isArray(value)) throw new RpcParseError("token accounts value is not a list");
  let total = BigInt(0);
  let frozen = false;
  for (const [i, entry] of value.entries()) {
    const info = rec(rec(rec(rec(rec(entry, `account ${i}`).account, "account").data, "data").parsed, "parsed").info, "info");
    if (info.mint !== mint) throw new RpcParseError("token account for a different mint");
    const amount = rec(info.tokenAmount, "tokenAmount").amount;
    if (!isRawAmount(amount)) throw new RpcParseError("token amount invalid");
    total += BigInt(amount);
    if (info.state === "frozen") frozen = true;
    else if (info.state !== "initialized") throw new RpcParseError("unknown token account state");
  }
  return {
    totalRaw: total.toString(),
    account: value.length === 0 ? { state: "none" } : { state: "exists", frozen },
  };
}

export type SignatureStatus =
  | { state: "not-found" }
  | { state: "failed"; slot: number }
  | { state: "processed" | "confirmed" | "finalized"; slot: number };

/** getSignatureStatuses([signature]) result. */
export function parseSignatureStatus(result: unknown): SignatureStatus {
  const value = rec(result, "signature statuses result").value;
  if (!Array.isArray(value) || value.length !== 1) throw new RpcParseError("expected one status");
  const status = value[0];
  if (status === null) return { state: "not-found" };
  const s = rec(status, "status");
  const slot = s.slot;
  if (typeof slot !== "number" || !Number.isSafeInteger(slot)) throw new RpcParseError("slot invalid");
  if (s.err !== null && s.err !== undefined) return { state: "failed", slot };
  const level = s.confirmationStatus;
  if (level !== "processed" && level !== "confirmed" && level !== "finalized") throw new RpcParseError("confirmation status invalid");
  return { state: level, slot };
}
