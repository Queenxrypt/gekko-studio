/**
 * TEST FIXTURES ONLY. Never import from application code.
 *
 * Builds complete, correctly encoded version 0 transactions shaped like the
 * Jupiter orders read on December 14, 2026, and a stand-in for the RPC
 * simulator. The wallets are made for each test run. The simulator returns
 * whatever the test tells it to: it shows how the checks react, not that a
 * live purchase works.
 */
import { base58Encode, base64ToBytes, bytesToBase64 } from "./bytes";
import { splitTransaction } from "./transaction";
import { decodeMessage } from "./message";
import type { AccountSnapshot } from "./simulation-check";
import { ASSOCIATED_TOKEN, COMPUTE_BUDGET, SYSTEM_PROGRAM, type ExpectedSwap } from "./transaction-check";
import { TOKEN_2022_PROGRAM, TOKEN_PROGRAM } from "./token-state";
import { USDC_MINT, WRAPPED_SOL_MINT } from "./tokens";
import type { RpcCall } from "@/lib/solana/rpc";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function base58Decode(text: string): Uint8Array {
  let value = BigInt(0);
  for (const c of text) value = value * BigInt(58) + BigInt(ALPHABET.indexOf(c));
  const out: number[] = [];
  while (value > BigInt(0)) {
    out.unshift(Number(value % BigInt(256)));
    value /= BigInt(256);
  }
  for (const c of text) {
    if (c !== "1") break;
    out.unshift(0);
  }
  return Uint8Array.from(out);
}

/** A distinct, valid-looking address for each number. */
export const addressOf = (n: number) => base58Encode(Uint8Array.from({ length: 32 }, (_, i) => (i === 0 ? 200 : (n * 7 + i) % 256)));

const u64 = (value: bigint): number[] => {
  const out = new Uint8Array(8);
  new DataView(out.buffer).setBigUint64(0, value, true);
  return [...out];
};

export interface Meta {
  address: string;
  signer?: boolean;
  writable?: boolean;
}
export interface TestInstruction {
  program: string;
  accounts: Meta[];
  data: number[];
}

/** Unsigned version 0 transaction. Accounts in `table` (address, contents) are loaded from that lookup table. */
export function buildTransaction(feePayer: string, instructions: TestInstruction[], table?: { address: string; contents: string[] }): Uint8Array {
  const metas = new Map<string, { signer: boolean; writable: boolean }>([[feePayer, { signer: true, writable: true }]]);
  for (const ix of instructions) {
    for (const a of ix.accounts) {
      const m = metas.get(a.address) ?? { signer: false, writable: false };
      metas.set(a.address, { signer: m.signer || a.signer === true, writable: m.writable || a.writable === true });
    }
    if (!metas.has(ix.program)) metas.set(ix.program, { signer: false, writable: false });
  }
  const programs = new Set(instructions.map((ix) => ix.program));
  const loaded = (address: string) => Boolean(table?.contents.includes(address)) && !metas.get(address)!.signer && !programs.has(address);
  const pick = (signer: boolean, writable: boolean) => [...metas].filter(([a, m]) => !loaded(a) && m.signer === signer && m.writable === writable).map(([a]) => a);
  const groups = [pick(true, true), pick(true, false), pick(false, true), pick(false, false)];
  const fromTable = (writable: boolean) => [...metas].filter(([a, m]) => loaded(a) && m.writable === writable).map(([a]) => a);
  const keys = [...groups.flat()];
  const all = [...keys, ...fromTable(true), ...fromTable(false)];
  const index = (address: string) => all.indexOf(address);
  const signers = groups[0].length + groups[1].length;
  const message = [
    0x80, signers, groups[1].length, groups[3].length,
    keys.length, ...keys.flatMap((k) => [...base58Decode(k)]),
    ...new Array<number>(32).fill(9),
    instructions.length,
    ...instructions.flatMap((ix) => [index(ix.program), ix.accounts.length, ...ix.accounts.map((a) => index(a.address)), ix.data.length, ...ix.data]),
    ...(table
      ? [1, ...base58Decode(table.address), ...[true, false].flatMap((w) => [fromTable(w).length, ...fromTable(w).map((a) => table.contents.indexOf(a))])]
      : [0]),
  ];
  return Uint8Array.from([signers, ...new Array<number>(signers * 64).fill(0), ...message]);
}

export const JUPITER = "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4";
export const RENT = BigInt(2_039_280);
export const TAKER_USDC = addressOf(1);
export const TAKER_PRODUCT = addressOf(2);
export const TAKER_WSOL = addressOf(3);
export const POOL_IN = addressOf(4);
export const POOL_OUT = addressOf(5);
export const STRANGER = addressOf(6);
export const TAKER_OTHER = addressOf(7);

export const computeBudget: TestInstruction = { program: COMPUTE_BUDGET, accounts: [], data: [2, 64, 13, 3, 0] };
export const createAccount = (taker: string, mint: string, account = TAKER_PRODUCT, owner = taker, action = 1): TestInstruction => ({
  program: ASSOCIATED_TOKEN,
  accounts: [{ address: taker, signer: true, writable: true }, { address: account, writable: true }, { address: owner }, { address: mint }, { address: SYSTEM_PROGRAM }, { address: TOKEN_2022_PROGRAM }],
  data: [action],
});
export const swapInstruction = (taker: string, extra: Meta[] = []): TestInstruction => ({
  program: JUPITER,
  accounts: [{ address: taker, signer: true, writable: true }, { address: TAKER_USDC, writable: true }, { address: POOL_IN, writable: true }, { address: POOL_OUT, writable: true }, { address: TAKER_PRODUCT, writable: true }, ...extra],
  data: [1, 2, 3, 4],
});
export const solTransfer = (from: string, to: string, lamports: bigint): TestInstruction => ({
  program: SYSTEM_PROGRAM,
  accounts: [{ address: from, signer: true, writable: true }, { address: to, writable: true }],
  data: [2, 0, 0, 0, ...u64(lamports)],
});
export const tokenAction = (data: number[], accounts: Meta[]): TestInstruction => ({ program: TOKEN_PROGRAM, accounts, data });
export const syncWrappedSol = tokenAction([17], [{ address: TAKER_WSOL, writable: true }]);
export const closeWrappedSol = (taker: string, destination = taker): TestInstruction =>
  tokenAction([9], [{ address: TAKER_WSOL, writable: true }, { address: destination, writable: true }, { address: taker, signer: true }]);

/** The usual order: pay USDC, receive the product. */
export const usualSwap = (taker: string, productMint: string): TestInstruction[] => [computeBudget, createAccount(taker, productMint), swapInstruction(taker)];

// ---------- Accounts ----------

export const walletAccount = (address: string, lamports: bigint, over: Partial<NonNullable<AccountSnapshot["account"]>> = {}): AccountSnapshot => ({
  address,
  account: { owner: SYSTEM_PROGRAM, lamports, data: new Uint8Array(), ...over },
});

export function tokenAccount(
  address: string,
  t: { mint: string; owner: string; amount: bigint; delegate?: string; closeAuthority?: string; frozen?: boolean; program?: string },
): AccountSnapshot {
  const data = new Uint8Array(t.program === TOKEN_2022_PROGRAM ? 170 : 165);
  data.set(base58Decode(t.mint), 0);
  data.set(base58Decode(t.owner), 32);
  data.set(u64(t.amount), 64);
  if (t.delegate) data.set([1, 0, 0, 0, ...base58Decode(t.delegate)], 72);
  data[108] = t.frozen ? 2 : 1;
  if (t.closeAuthority) data.set([1, 0, 0, 0, ...base58Decode(t.closeAuthority)], 129);
  if (data.length > 165) data[165] = 2;
  return { address, account: { owner: t.program ?? TOKEN_PROGRAM, lamports: RENT, data } };
}

export interface World {
  before: AccountSnapshot[];
  after: AccountSnapshot[];
}

/** The wallet pays exactly what was agreed and receives exactly the minimum. */
export function goodOutcome(e: ExpectedSwap): World {
  const sol = BigInt(2_000_000_000);
  const usdc = BigInt(500_000_000);
  const paysSol = e.inputMint === WRAPPED_SOL_MINT;
  return {
    before: [walletAccount(e.taker, sol), tokenAccount(TAKER_USDC, { mint: USDC_MINT, owner: e.taker, amount: usdc }), { address: TAKER_PRODUCT, account: null }],
    after: [
      walletAccount(e.taker, sol - RENT - BigInt(5_000) - (paysSol ? e.inAmount : BigInt(0))),
      tokenAccount(TAKER_USDC, { mint: USDC_MINT, owner: e.taker, amount: usdc - (paysSol ? BigInt(0) : e.inAmount) }),
      tokenAccount(TAKER_PRODUCT, { mint: e.outputMint, owner: e.taker, amount: e.minOutAmount, program: TOKEN_2022_PROGRAM }),
    ],
  };
}

const toRpc = (a: AccountSnapshot | undefined) => (a?.account ? { owner: a.account.owner, lamports: Number(a.account.lamports), data: [bytesToBase64(a.account.data), "base64"] } : null);

/** An RPC that answers getMultipleAccounts with `before` and simulateTransaction with `after`. */
export function fakeRpc(world: World, options: { err?: unknown; tables?: AccountSnapshot[] } = {}): { rpc: RpcCall; methods: string[] } {
  const methods: string[] = [];
  const find = (list: AccountSnapshot[], address: string) => toRpc(list.find((a) => a.address === address));
  const rpc: RpcCall = async (method, params) => {
    methods.push(method);
    if (method === "getMultipleAccounts") return { value: (params[0] as string[]).map((a) => find([...world.before, ...(options.tables ?? [])], a)) };
    if (method !== "simulateTransaction") throw new Error(`unexpected RPC method ${method}`);
    decodeMessage(splitTransaction(base64ToBytes(params[0] as string)).message); // must be a whole transaction
    const { addresses } = (params[1] as { accounts: { addresses: string[] } }).accounts;
    return { value: { err: options.err ?? null, accounts: options.err ? null : addresses.map((a) => find(world.after, a)) } };
  };
  return { rpc, methods };
}

/** Raw contents of an address lookup table account. */
export function lookupTable(address: string, contents: string[], deactivated = false): AccountSnapshot {
  const header = new Uint8Array(56);
  header[0] = 1;
  if (!deactivated) header.fill(255, 4, 12);
  return { address, account: { owner: "AddressLookupTab1e1111111111111111111111111", lamports: RENT, data: Uint8Array.from([...header, ...contents.flatMap((c) => [...base58Decode(c)])]) } };
}
