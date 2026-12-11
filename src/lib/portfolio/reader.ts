import "server-only";

import { parseLamports, parseOwnerTokenAccounts, RpcParseError, type OwnedMint } from "@/lib/solana/parse";
import { RpcError, type RpcCall, type RpcErrorKind } from "@/lib/solana/rpc";
import { CLOCK_SYSVAR, parseTokenStates, TOKEN_2022_PROGRAM, TOKEN_PROGRAM, TokenStateParseError, type MintStateResult } from "@/lib/trade/token-state";

/**
 * Server-only Solana reads for Portfolio, through the same RPC client as
 * Trade (SOLANA_RPC_URL, no fallback). Read-only. Each balance read settles
 * on its own so one failure gives a partial result, never a false zero.
 */

export type ReadResult<T> = { ok: true; value: T } | { ok: false; kind: RpcErrorKind };

/** getMultipleAccounts takes at most 100 accounts: 99 mints + the Clock. */
export const MINTS_PER_CALL = 99;
/** At most this many calls per refresh; further mints are left unread (and say so). */
export const MAX_MINT_CALLS = 3;

const CONFIG = { encoding: "jsonParsed", commitment: "confirmed" } as const;

export interface PortfolioBalances {
  sol: ReadResult<string>;
  token: ReadResult<OwnedMint[]>;
  token2022: ReadResult<OwnedMint[]>;
}

export interface PortfolioReader {
  readBalances(owner: string): Promise<PortfolioBalances>;
  readMints(mints: readonly string[]): Promise<ReadResult<{ states: Map<string, MintStateResult>; slot: number | null }>>;
}

async function settle<T>(fn: () => Promise<T>): Promise<ReadResult<T>> {
  try {
    return { ok: true, value: await fn() };
  } catch (error) {
    if (error instanceof RpcError) return { ok: false, kind: error.kind };
    if (error instanceof RpcParseError || error instanceof TokenStateParseError) return { ok: false, kind: "malformed" };
    throw error;
  }
}

export function createPortfolioReader(rpc: RpcCall, now: () => Date = () => new Date()): PortfolioReader {
  return {
    async readBalances(owner) {
      const [sol, token, token2022] = await Promise.all([
        settle(async () => parseLamports(await rpc("getBalance", [owner, { commitment: "confirmed" }]))),
        settle(async () => parseOwnerTokenAccounts(await rpc("getTokenAccountsByOwner", [owner, { programId: TOKEN_PROGRAM }, CONFIG]), owner, TOKEN_PROGRAM)),
        settle(async () =>
          parseOwnerTokenAccounts(await rpc("getTokenAccountsByOwner", [owner, { programId: TOKEN_2022_PROGRAM }, CONFIG]), owner, TOKEN_2022_PROGRAM),
        ),
      ]);
      return { sol, token, token2022 };
    },

    async readMints(mints) {
      return settle(async () => {
        const states = new Map<string, MintStateResult>();
        let slot: number | null = null;
        const limited = mints.slice(0, MINTS_PER_CALL * MAX_MINT_CALLS);
        for (let i = 0; i < limited.length; i += MINTS_PER_CALL) {
          const chunk = limited.slice(i, i + MINTS_PER_CALL);
          // Each chunk carries its own Clock, so every multiplier is chosen at the slot of its own read.
          const result = await rpc("getMultipleAccounts", [[...chunk, CLOCK_SYSVAR], CONFIG]);
          const parsed = parseTokenStates(chunk, result, now().toISOString());
          for (const [mint, r] of parsed) {
            states.set(mint, r);
            if (r.ok) slot = slot === null ? r.state.slot : Math.min(slot, r.state.slot);
          }
        }
        return { states, slot };
      });
    },
  };
}
