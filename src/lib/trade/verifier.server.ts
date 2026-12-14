import "server-only";

import type { RpcCall } from "@/lib/solana/rpc";
import { base64ToBytes, bytesToBase64 } from "./bytes";
import { decodeMessage, parseLookupTable, resolveMessage, type ResolvedMessage } from "./message";
import { checkSimulation, parseTokenAccount, type AccountSnapshot } from "./simulation-check";
import { sameBytes, splitTransaction, TransactionParseError } from "./transaction";
import { instructionProblems, type ExpectedSwap } from "./transaction-check";

/**
 * Inspects an order's transaction before anyone is asked to sign it, and
 * again before it is submitted: decode, check every instruction, then run it
 * on an RPC simulator and compare the wallet before and after. Read-only:
 * simulateTransaction never sends anything and needs no signature.
 */

export type Verification =
  /** `received`: raw amount of the product that arrived in the test run. */
  | { state: "ok"; received: string }
  /** The transaction must not be signed or sent. */
  | { state: "rejected"; problems: string[] }
  /** It could not be checked. Treated the same as a refusal. */
  | { state: "unavailable" };

export interface TransactionVerifier {
  verify(transaction: Uint8Array, expected: ExpectedSwap, maxNetworkFeeLamports: number): Promise<Verification>;
}

const LOOKUP_TABLE_PROGRAM = "AddressLookupTab1e1111111111111111111111111";
const COMMITMENT = { commitment: "confirmed" } as const;

/** A list of accounts from the RPC, in the order requested. Throws on any other shape. */
function readAccounts(list: unknown, addresses: readonly string[]): AccountSnapshot[] {
  if (!Array.isArray(list) || list.length !== addresses.length) throw new Error("unexpected account list");
  return list.map((item, i) => {
    const address = addresses[i];
    if (item === null) return { address, account: null };
    const a = item as { owner?: unknown; lamports?: unknown; data?: unknown };
    if (typeof a.owner !== "string" || typeof a.lamports !== "number" || !Number.isInteger(a.lamports) || !Array.isArray(a.data) || typeof a.data[0] !== "string" || a.data[1] !== "base64") {
      throw new Error("unexpected account");
    }
    // A closed account can come back as an empty one with no SOL.
    if (a.lamports === 0) return { address, account: null };
    return { address, account: { owner: a.owner, lamports: BigInt(a.lamports), data: base64ToBytes(a.data[0]) } };
  });
}

/** True when nothing the wallet owns differs between two reads of the same accounts. */
function walletUnchanged(a: readonly AccountSnapshot[], b: readonly AccountSnapshot[], wallet: string): boolean {
  const same = (x: AccountSnapshot["account"], y: AccountSnapshot["account"]) =>
    x === null || y === null ? x === y : x.owner === y.owner && x.lamports === y.lamports && sameBytes(x.data, y.data);
  return a.every((before, i) => {
    const mine = before.address === wallet || parseTokenAccount(before)?.owner === wallet || parseTokenAccount(b[i])?.owner === wallet;
    return !mine || same(before.account, b[i].account);
  });
}

/** The RPC reads and the simulation are separate calls, so a busy wallet can change between them. */
const MAX_ATTEMPTS = 3;

const valueOf = (result: unknown): unknown => (typeof result === "object" && result !== null ? (result as { value?: unknown }).value : undefined);

export function createTransactionVerifier(rpc: RpcCall): TransactionVerifier {
  async function readMany(addresses: readonly string[]): Promise<AccountSnapshot[]> {
    return readAccounts(valueOf(await rpc("getMultipleAccounts", [addresses, { encoding: "base64", ...COMMITMENT }])), addresses);
  }

  return {
    async verify(transaction, expected, maxNetworkFeeLamports) {
      let message: ResolvedMessage;
      try {
        const decoded = decodeMessage(splitTransaction(transaction).message);
        const tables = new Map<string, string[]>();
        if (decoded.lookups.length > 0) {
          for (const { address, account } of await readMany(decoded.lookups.map((l) => l.table))) {
            if (account?.owner !== LOOKUP_TABLE_PROGRAM) throw new TransactionParseError("address table not found");
            tables.set(address, parseLookupTable(account.data));
          }
        }
        message = resolveMessage(decoded, tables);
      } catch (error) {
        return error instanceof TransactionParseError ? { state: "rejected", problems: ["The order’s transaction has a format Gekko Studio cannot check."] } : { state: "unavailable" };
      }

      const problems = instructionProblems(message, expected);
      if (problems.length > 0) return { state: "rejected", problems };

      try {
        const addresses = message.writable;
        let before = await readMany(addresses);
        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
          const result = valueOf(
            await rpc("simulateTransaction", [
              bytesToBase64(transaction),
              { encoding: "base64", sigVerify: false, replaceRecentBlockhash: false, ...COMMITMENT, accounts: { encoding: "base64", addresses } },
            ]),
          );
          if (typeof result !== "object" || result === null || !("err" in result)) return { state: "unavailable" };
          const failed = result.err !== null;
          const after = failed ? [] : readAccounts((result as { accounts?: unknown }).accounts, addresses);
          // The comparison only means something if the wallet stood still around the simulation.
          const again = await readMany(addresses);
          if (walletUnchanged(before, again, expected.taker)) {
            const check = checkSimulation({ failed, before, after }, expected, maxNetworkFeeLamports);
            return check.ok ? { state: "ok", received: check.received.toString() } : { state: "rejected", problems: check.problems };
          }
          before = again;
        }
        return { state: "unavailable" };
      } catch {
        return { state: "unavailable" };
      }
    },
  };
}
