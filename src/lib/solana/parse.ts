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

/** One mint's balance across all of an owner's token accounts under one token program. */
export interface OwnedMint {
  mint: string;
  /** Sum of raw base units (exact). */
  totalRaw: string;
  /** Decimals reported on the token accounts (the mint's decimals). */
  decimals: number;
  accounts: number;
  /** True if any of these accounts is frozen. */
  frozen: boolean;
}

/**
 * getTokenAccountsByOwner(owner, { programId }, { encoding: "jsonParsed" }).
 * Every account must be owned by `programId` and belong to `owner`; amounts
 * are taken from the raw `amount` (never the wallet-formatted ui amount) and
 * summed per mint with BigInt. Result is sorted by mint for stable output.
 */
export function parseOwnerTokenAccounts(result: unknown, owner: string, programId: string): OwnedMint[] {
  const value = rec(result, "token accounts result").value;
  if (!Array.isArray(value)) throw new RpcParseError("token accounts value is not a list");
  const byMint = new Map<string, { total: bigint; decimals: number; accounts: number; frozen: boolean }>();
  for (const [i, entry] of value.entries()) {
    const account = rec(rec(entry, `account ${i}`).account, "account");
    if (account.owner !== programId) throw new RpcParseError("token account owned by a different program");
    const parsed = rec(rec(account.data, "data").parsed, "parsed");
    if (parsed.type !== "account") throw new RpcParseError("not a token account");
    const info = rec(parsed.info, "info");
    if (info.owner !== owner) throw new RpcParseError("token account for a different owner");
    if (typeof info.mint !== "string" || info.mint === "") throw new RpcParseError("token account mint invalid");
    const tokenAmount = rec(info.tokenAmount, "tokenAmount");
    if (!isRawAmount(tokenAmount.amount)) throw new RpcParseError("token amount invalid");
    const decimals = tokenAmount.decimals;
    if (typeof decimals !== "number" || !Number.isSafeInteger(decimals) || decimals < 0 || decimals > 18) {
      throw new RpcParseError("token decimals invalid");
    }
    if (info.state !== "initialized" && info.state !== "frozen") throw new RpcParseError("unknown token account state");
    const prev = byMint.get(info.mint);
    if (prev && prev.decimals !== decimals) throw new RpcParseError("inconsistent decimals for one mint");
    byMint.set(info.mint, {
      total: (prev?.total ?? BigInt(0)) + BigInt(tokenAmount.amount),
      decimals,
      accounts: (prev?.accounts ?? 0) + 1,
      frozen: (prev?.frozen ?? false) || info.state === "frozen",
    });
  }
  return [...byMint.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([mint, v]) => ({ mint, totalRaw: v.total.toString(), decimals: v.decimals, accounts: v.accounts, frozen: v.frozen }));
}
