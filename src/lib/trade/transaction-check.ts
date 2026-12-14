import type { ResolvedInstruction, ResolvedMessage } from "./message";
import { TOKEN_2022_PROGRAM, TOKEN_PROGRAM } from "./token-state";
import { WRAPPED_SOL_MINT } from "./tokens";

/**
 * What an order's transaction is allowed to contain. Deliberately a short
 * allowlist: an instruction that is not recognised means the order is refused,
 * even if it might be harmless.
 *
 * The swap programs below cannot be judged from their bytes alone. Their
 * effect on the wallet is checked by simulation (simulation-check.ts). Both
 * checks must pass.
 */

export const COMPUTE_BUDGET = "ComputeBudget111111111111111111111111111111";
export const SYSTEM_PROGRAM = "11111111111111111111111111111111";
export const ASSOCIATED_TOKEN = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL";

/**
 * Programs seen in real Jupiter V2 orders for catalogue products on December
 * 14, 2026, except the Jupiter aggregator, which Jupiter documents and which
 * was not in the sample.
 */
export const SWAP_PROGRAMS: Readonly<Record<string, string>> = {
  JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4: "Jupiter aggregator",
  "61DFfeTKM7trxYcPQCM78bJ794ddZprZpAwAnLiwTpYH": "JupiterZ order engine",
  proVF4pMXVaYqmy4NjniPh4pqKNfMmsihgd4wdkCX3u: "OKX router",
  DF1ow4tspfHX9JwWJsAb9epbkA8hmpSEAtxXy1V27QBH: "DFlow aggregator",
};

/** Not swaps themselves, but present around some of them. */
const HELPER_PROGRAMS: Readonly<Record<string, string>> = {
  jupgfSgfuAXv4B6R2Uxu85Z1qdzgju79s6MfZekN6XS: "Jupiter gasless",
  XzTT4XB8m7sLD2xi6snefSasaswsKCxx5Tifjondogm: "Ondo token program",
  KeccakSecp256k11111111111111111111111111111: "Solana signature check",
};

export interface ExpectedSwap {
  taker: string;
  inputMint: string;
  outputMint: string;
  /** Raw amount the user agreed to pay. */
  inAmount: bigint;
  /** Raw minimum the user was shown. */
  minOutAmount: bigint;
}

const u64 = (data: Uint8Array, at: number) => new DataView(data.buffer, data.byteOffset, data.byteLength).getBigUint64(at, true);
const isToken = (program: string) => program === TOKEN_PROGRAM || program === TOKEN_2022_PROGRAM;

/** Reasons to refuse the transaction. Empty means every instruction is recognised and allowed. */
export function instructionProblems(message: ResolvedMessage, expected: ExpectedSwap): string[] {
  const { taker } = expected;
  const problems: string[] = [];
  if (!message.signers.includes(taker)) problems.push("The transaction is not for your wallet.");
  const solInput = expected.inputMint === WRAPPED_SOL_MINT;
  const synced = new Set(message.instructions.filter((ix) => isToken(ix.program) && ix.data[0] === 17).map((ix) => ix.accounts[0]));
  let wrapped = BigInt(0);
  // One router may need several instructions (DFlow wraps SOL in its own step). Two routers are never one order.
  const routers = new Set<string>();

  for (const ix of message.instructions) {
    if (ix.program === COMPUTE_BUDGET || Object.hasOwn(HELPER_PROGRAMS, ix.program)) continue;
    if (Object.hasOwn(SWAP_PROGRAMS, ix.program)) routers.add(ix.program);
    else if (ix.program === SYSTEM_PROGRAM) {
      // Only wrapping the user's own SOL: a transfer into an account that is then synced as wrapped SOL.
      const transfer = ix.data.length === 12 && ix.data[0] === 2 && ix.data[1] === 0 && ix.data[2] === 0 && ix.data[3] === 0;
      if (!transfer || !solInput || ix.accounts[0] !== taker || !synced.has(ix.accounts[1])) problems.push("The transaction moves SOL in a way that is not part of this swap.");
      else wrapped += u64(ix.data, 4);
    } else if (isToken(ix.program)) {
      if (!allowedTokenAction(ix, taker)) problems.push("The transaction contains a token action that is not part of this swap, such as a transfer or an approval.");
    } else if (ix.program === ASSOCIATED_TOKEN) {
      const [, , owner, mint] = ix.accounts;
      const creates = ix.data.length === 0 || (ix.data.length === 1 && ix.data[0] <= 1);
      if (!creates) problems.push("The transaction contains a token account action that is not part of this swap.");
      else if (owner !== taker) problems.push("The transaction opens a token account for someone else.");
      else if (![expected.inputMint, expected.outputMint, WRAPPED_SOL_MINT].includes(mint)) problems.push("The transaction opens an account for a token that is not part of this swap.");
    } else problems.push(`The transaction uses a program Gekko Studio does not recognise (${ix.program}).`);
  }
  if (wrapped > expected.inAmount) problems.push("The transaction takes more SOL than you agreed to pay.");
  if (routers.size !== 1) problems.push(routers.size === 0 ? "The transaction does not contain a swap." : "The transaction uses more than one swap service.");
  return [...new Set(problems)];
}

/**
 * Only syncing wrapped SOL, and closing an account when its SOL goes back to
 * the user. Direct transfers, approvals, burns and changes of ownership are
 * never part of an order here.
 */
function allowedTokenAction(ix: ResolvedInstruction, taker: string): boolean {
  if (ix.data.length !== 1) return false;
  if (ix.data[0] === 17) return true;
  return ix.data[0] === 9 && ix.accounts[1] === taker && ix.accounts[2] === taker;
}
