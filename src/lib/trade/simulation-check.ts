import { base58Encode } from "./bytes";
import { TOKEN_2022_PROGRAM, TOKEN_PROGRAM } from "./token-state";
import { WRAPPED_SOL_MINT } from "./tokens";
import { SYSTEM_PROGRAM, type ExpectedSwap } from "./transaction-check";

/**
 * Compares the accounts a transaction can change before and after a
 * simulated run. The order is accepted only if the wallet pays no more than
 * agreed, receives at least the minimum shown, and nothing else it owns is
 * worse off. A simulation is a forecast, not a guarantee: the chain can
 * change before the real transaction lands.
 */

export interface AccountSnapshot {
  address: string;
  /** Null when the account does not exist. */
  account: { owner: string; lamports: bigint; data: Uint8Array } | null;
}

export interface SimulationResult {
  /** True when the simulated transaction failed. */
  failed: boolean;
  before: readonly AccountSnapshot[];
  after: readonly AccountSnapshot[];
}

interface TokenAccount {
  mint: string;
  owner: string;
  amount: bigint;
  delegate: string | null;
  closeAuthority: string | null;
  frozen: boolean;
}

const ZERO = BigInt(0);

/** Token account fields shared by both token programs. Null for mints and anything else. */
export function parseTokenAccount({ account }: AccountSnapshot): TokenAccount | null {
  if (!account || (account.owner !== TOKEN_PROGRAM && account.owner !== TOKEN_2022_PROGRAM)) return null;
  const { data } = account;
  // Token-2022 accounts with extensions carry a type byte after the base layout: 2 is a token account.
  if (data.length < 165 || (data.length > 165 && data[165] !== 2) || data[108] === 0) return null;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const key = (at: number) => base58Encode(data.subarray(at, at + 32));
  return {
    mint: key(0),
    owner: key(32),
    amount: view.getBigUint64(64, true),
    delegate: view.getUint32(72, true) === 0 ? null : key(76),
    closeAuthority: view.getUint32(129, true) === 0 ? null : key(133),
    frozen: data[108] === 2,
  };
}

export type SimulationCheck = { ok: true; received: bigint } | { ok: false; problems: string[] };

export function checkSimulation(sim: SimulationResult, expected: ExpectedSwap, maxNetworkFeeLamports: number): SimulationCheck {
  if (sim.failed) return { ok: false, problems: ["A test run of this order failed, so it was not offered for signing."] };
  const { taker } = expected;
  const problems: string[] = [];
  if (sim.after.length !== sim.before.length || sim.after.some((a, i) => a.address !== sim.before[i].address)) {
    return { ok: false, problems: ["The test run of this order was incomplete."] };
  }

  /** Change in what the wallet owns, per mint, over all of its token accounts. */
  const change = new Map<string, bigint>();
  const add = (mint: string, amount: bigint) => change.set(mint, (change.get(mint) ?? ZERO) + amount);

  sim.before.forEach((snapshot, i) => {
    const pre = parseTokenAccount(snapshot);
    const post = parseTokenAccount(sim.after[i]);
    const mine = pre?.owner === taker ? pre : null;
    if (mine) {
      add(mine.mint, -mine.amount);
      if (post && post.owner !== taker) problems.push("The order would hand one of your token accounts to someone else.");
    }
    if (post?.owner === taker) {
      add(post.mint, post.amount);
      if (post.delegate !== null && post.delegate !== mine?.delegate) problems.push("The order would let someone else spend your tokens.");
      if (post.closeAuthority !== null && post.closeAuthority !== mine?.closeAuthority) problems.push("The order would let someone else close your token account.");
      if (post.frozen && post.mint === expected.outputMint) problems.push("The tokens would arrive frozen.");
    }
  });

  // SOL and wrapped SOL count as one balance: wrapping moves value between them.
  const walletIn = (list: readonly AccountSnapshot[]) => list.find((a) => a.address === taker)?.account ?? null;
  const solBefore = walletIn(sim.before);
  const solAfter = walletIn(sim.after);
  if (solBefore && !solAfter) problems.push("The order would empty your wallet.");
  if (solAfter && (solAfter.owner !== SYSTEM_PROGRAM || solAfter.data.length > 0)) problems.push("The order would change who controls your wallet.");
  const solSpent = (solBefore?.lamports ?? ZERO) - (solAfter?.lamports ?? ZERO) - (change.get(WRAPPED_SOL_MINT) ?? ZERO);
  const solAllowed = BigInt(maxNetworkFeeLamports) + (expected.inputMint === WRAPPED_SOL_MINT ? expected.inAmount : ZERO);
  if (solSpent > solAllowed) problems.push("The order would take more SOL than shown.");

  for (const [mint, delta] of change) {
    if (mint === WRAPPED_SOL_MINT || mint === expected.outputMint) continue;
    if (mint === expected.inputMint) {
      if (-delta > expected.inAmount) problems.push("The order would take more than you agreed to pay.");
    } else if (delta < ZERO) problems.push("The order would take another token from your wallet.");
  }
  const received = change.get(expected.outputMint) ?? ZERO;
  if (received <= ZERO || received < expected.minOutAmount) problems.push("The order would deliver less than the minimum shown, or deliver it to someone else.");
  return problems.length > 0 ? { ok: false, problems: [...new Set(problems)] } : { ok: true, received };
}
