import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { AAPLX, testWallet } from "./purchase-test-fixtures";
import type { AccountSnapshot } from "./simulation-check";
import { decodeMessage } from "./message";
import { splitTransaction, TransactionParseError } from "./transaction";
import type { ExpectedSwap } from "./transaction-check";
import {
  addressOf, buildTransaction, closeWrappedSol, computeBudget, createAccount, fakeRpc, goodOutcome, lookupTable, POOL_IN, POOL_OUT, RENT, solTransfer, STRANGER, swapInstruction,
  syncWrappedSol, TAKER_OTHER, TAKER_PRODUCT, TAKER_USDC, TAKER_WSOL, tokenAccount, tokenAction, usualSwap, walletAccount, type TestInstruction, type World,
} from "./transaction-test-fixtures";
import { USDC_MINT, WRAPPED_SOL_MINT } from "./tokens";
import { createTransactionVerifier } from "./verifier.server";

// SIMULATED: the transactions are complete and correctly encoded, but the RPC is a stand-in. No wallet and no network.

const taker = testWallet().address;
const FEE_CAP = 5_000_000;
const usdcSwap: ExpectedSwap = { taker, inputMint: USDC_MINT, outputMint: AAPLX.mint, inAmount: BigInt(20_000_000), minOutAmount: BigInt(7_000_000) };
const solSwap: ExpectedSwap = { ...usdcSwap, inputMint: WRAPPED_SOL_MINT, inAmount: BigInt(100_000_000) };
const solInstructions = (lamports = solSwap.inAmount): TestInstruction[] => [
  computeBudget,
  createAccount(taker, WRAPPED_SOL_MINT, TAKER_WSOL),
  solTransfer(taker, TAKER_WSOL, lamports),
  syncWrappedSol,
  createAccount(taker, AAPLX.mint),
  swapInstruction(taker),
  closeWrappedSol(taker),
];

async function verify(instructions: TestInstruction[], expected = usdcSwap, change: (w: World) => void = () => {}, options: Parameters<typeof fakeRpc>[1] = {}, feePayer = taker) {
  const world = goodOutcome(expected);
  change(world);
  const { rpc, methods } = fakeRpc(world, options);
  return { result: await createTransactionVerifier(rpc).verify(buildTransaction(feePayer, instructions), expected, FEE_CAP), methods };
}
const put = (list: AccountSnapshot[], a: AccountSnapshot) => {
  const i = list.findIndex((x) => x.address === a.address);
  if (i < 0) list.push(a);
  else list[i] = a;
};
const usdcHolding = (amount: bigint) => tokenAccount(TAKER_USDC, { mint: USDC_MINT, owner: taker, amount });
const rejected = (pattern: RegExp) => ({ state: "rejected", problems: expect.arrayContaining([expect.stringMatching(pattern)]) });

describe("accepted orders", () => {
  it("accepts a normal USDC and a normal SOL order, and only ever reads or simulates", async () => {
    const usdc = await verify(usualSwap(taker, AAPLX.mint));
    expect(usdc.result).toEqual({ state: "ok", received: "7000000" });
    expect(usdc.methods).toEqual(["getMultipleAccounts", "simulateTransaction", "getMultipleAccounts"]);
    expect((await verify(solInstructions(), solSwap)).result).toMatchObject({ state: "ok" });
  });

  it("accepts an order whose fee is paid by a market maker", async () => {
    expect((await verify(usualSwap(taker, AAPLX.mint), usdcSwap, () => {}, {}, STRANGER)).result).toMatchObject({ state: "ok" });
  });

  it("reads accounts from an address table, and refuses a missing, closing or fake one", async () => {
    const table = addressOf(50);
    const contents = [addressOf(51), POOL_IN, POOL_OUT];
    const tx = buildTransaction(taker, usualSwap(taker, AAPLX.mint), { address: table, contents });
    const run = (tables: AccountSnapshot[]) => createTransactionVerifier(fakeRpc(goodOutcome(usdcSwap), { tables }).rpc).verify(tx, usdcSwap, FEE_CAP);
    expect(decodeMessage(splitTransaction(tx).message).lookups[0]).toMatchObject({ table, writable: [1, 2], readonly: [] });
    expect(await run([lookupTable(table, contents)])).toMatchObject({ state: "ok" });
    const fake = lookupTable(table, contents);
    fake.account!.owner = STRANGER;
    for (const tables of [[], [lookupTable(table, contents, true)], [lookupTable(table, [addressOf(51)])], [fake]]) expect(await run(tables)).toMatchObject({ state: "rejected" });
  });
});

describe("altered instructions", () => {
  const base = usualSwap(taker, AAPLX.mint);
  const acc = (address: string, over = {}) => ({ address, writable: true, ...over });

  it("refuses an unknown program, a missing swap or a second swap service", async () => {
    expect((await verify([...base, { program: addressOf(90), accounts: [], data: [1] }])).result).toEqual(rejected(/does not recognise/));
    expect((await verify(base.slice(0, 2))).result).toEqual(rejected(/does not contain a swap/));
    expect((await verify([...base, { ...swapInstruction(taker), program: "DF1ow4tspfHX9JwWJsAb9epbkA8hmpSEAtxXy1V27QBH" }])).result).toEqual(rejected(/more than one swap service/));
    // Seen on a real DFlow order: the same router wraps SOL in one step and swaps in the next.
    expect((await verify([...base, swapInstruction(taker)])).result).toMatchObject({ state: "ok" });
  });

  it("refuses any direct token transfer, approval, burn, ownership change or close to someone else", async () => {
    const accounts = [acc(TAKER_USDC), acc(STRANGER), acc(taker, { signer: true })];
    const amount = [1, 0, 0, 0, 0, 0, 0, 0];
    // 3 Transfer, 4 Approve, 6 SetAuthority, 8 Burn, 12 TransferChecked, 13 ApproveChecked, 9 CloseAccount
    for (const data of [[3, ...amount], [4, ...amount], [6, 2, 1], [8, ...amount], [12, ...amount, 6], [13, ...amount, 6], [9]]) {
      expect((await verify([...base, tokenAction(data, accounts)])).result, String(data[0])).toEqual(rejected(/not part of this swap/));
    }
  });

  it("refuses SOL transfers that are not wrapping the agreed amount", async () => {
    expect((await verify([...base, solTransfer(taker, STRANGER, BigInt(1))])).result).toEqual(rejected(/moves SOL/));
    expect((await verify([...solInstructions(), solTransfer(taker, STRANGER, BigInt(1))], solSwap)).result).toEqual(rejected(/moves SOL/));
    expect((await verify(solInstructions(solSwap.inAmount + BigInt(1)), solSwap)).result).toEqual(rejected(/more SOL than you agreed/));
    const nonce: TestInstruction = { program: "11111111111111111111111111111111", accounts: [acc(STRANGER)], data: [4, 0, 0, 0] };
    expect((await verify([nonce, ...base])).result).toEqual(rejected(/moves SOL/));
  });

  it("refuses token accounts for someone else, for another token, or with another action", async () => {
    expect((await verify([createAccount(taker, AAPLX.mint, TAKER_PRODUCT, STRANGER), swapInstruction(taker)])).result).toEqual(rejected(/for someone else/));
    expect((await verify([...base, createAccount(taker, addressOf(60), addressOf(61))])).result).toEqual(rejected(/not part of this swap/));
    expect((await verify([createAccount(taker, AAPLX.mint, TAKER_PRODUCT, taker, 2), swapInstruction(taker)])).result).toEqual(rejected(/not part of this swap/));
  });

  it("refuses a transaction for another wallet", async () => {
    expect((await verify(usualSwap(STRANGER, AAPLX.mint), usdcSwap, () => {}, {}, STRANGER)).result).toEqual(rejected(/not for your wallet/));
  });

  it("never simulates a transaction it has already refused", async () => {
    expect((await verify([...base, solTransfer(taker, STRANGER, BigInt(1))])).methods).toEqual([]);
  });
});

describe("altered outcomes in the test run", () => {
  const swap = usualSwap(taker, AAPLX.mint);
  const product = (over: Partial<Parameters<typeof tokenAccount>[1]>) => tokenAccount(TAKER_PRODUCT, { mint: AAPLX.mint, owner: taker, amount: usdcSwap.minOutAmount, ...over });
  const usdc = (over: Partial<Parameters<typeof tokenAccount>[1]>) => tokenAccount(TAKER_USDC, { mint: USDC_MINT, owner: taker, amount: BigInt(480_000_000), ...over });

  it.each<[string, RegExp, (w: World) => void]>([
    ["tokens delivered to someone else", /deliver it to someone else/, (w) => put(w.after, product({ owner: STRANGER }))],
    ["one unit less than the minimum", /less than the minimum/, (w) => put(w.after, product({ amount: usdcSwap.minOutAmount - BigInt(1) }))],
    ["a different token delivered", /less than the minimum/, (w) => put(w.after, product({ mint: addressOf(70) }))],
    ["one unit more taken than agreed", /more than you agreed/, (w) => put(w.after, usdc({ amount: BigInt(479_999_999) }))],
    ["your account handed over", /hand one of your token accounts/, (w) => put(w.after, usdc({ owner: STRANGER }))],
    ["a new delegate", /spend your tokens/, (w) => put(w.after, usdc({ delegate: STRANGER }))],
    ["a new close authority", /close your token account/, (w) => put(w.after, product({ closeAuthority: STRANGER }))],
    ["tokens arriving frozen", /arrive frozen/, (w) => put(w.after, product({ frozen: true }))],
    ["more SOL than the fee limit", /more SOL than shown/, (w) => put(w.after, walletAccount(taker, BigInt(2_000_000_000 - FEE_CAP - 1)))],
    ["the wallet assigned to a program", /who controls your wallet/, (w) => put(w.after, walletAccount(taker, BigInt(1_999_000_000), { owner: STRANGER }))],
    ["the wallet emptied", /empty your wallet/, (w) => put(w.after, { address: taker, account: null })],
  ])("refuses %s", async (_, pattern, change) => {
    expect((await verify(swap, usdcSwap, change)).result).toEqual(rejected(pattern));
  });

  it("refuses when another token in the wallet goes down, and allows an unchanged existing delegate", async () => {
    const withOther = [computeBudget, createAccount(taker, AAPLX.mint), swapInstruction(taker, [{ address: TAKER_OTHER, writable: true }])];
    const other = (amount: number) => tokenAccount(TAKER_OTHER, { mint: addressOf(71), owner: taker, amount: BigInt(amount) });
    const change = (after: AccountSnapshot) => (w: World) => {
      put(w.before, other(5));
      put(w.after, after);
    };
    expect((await verify(withOther, usdcSwap, change(other(4)))).result).toEqual(rejected(/another token/));
    expect((await verify(withOther, usdcSwap, change({ address: TAKER_OTHER, account: null }))).result).toEqual(rejected(/another token/));
    expect((await verify(withOther, usdcSwap, change(other(5)))).result).toMatchObject({ state: "ok" });
    const existing = (w: World) => {
      put(w.before, usdc({ amount: BigInt(500_000_000), delegate: STRANGER }));
      put(w.after, usdc({ delegate: STRANGER }));
    };
    expect((await verify(swap, usdcSwap, existing)).result).toMatchObject({ state: "ok" });
  });

  it("counts wrapped SOL together with SOL, so neither can be overspent", async () => {
    const wrapped = (amount: bigint) => tokenAccount(TAKER_WSOL, { mint: WRAPPED_SOL_MINT, owner: taker, amount });
    const spendWrapped = (w: World) => {
      put(w.before, wrapped(BigInt(50_000_000)));
      put(w.after, { address: TAKER_WSOL, account: null });
    };
    expect((await verify(solInstructions(), solSwap, spendWrapped)).result).toEqual(rejected(/more SOL than shown/));
    const returned = (w: World) => {
      spendWrapped(w);
      put(w.after, walletAccount(taker, BigInt(2_000_000_000 + 50_000_000) - RENT - solSwap.inAmount));
    };
    expect((await verify(solInstructions(), solSwap, returned)).result).toMatchObject({ state: "ok" });
  });

  it("refuses a transaction that fails in the test run", async () => {
    expect((await verify(swap, usdcSwap, () => {}, { err: { InstructionError: [2, "Custom"] } })).result).toEqual(rejected(/test run of this order failed/));
  });
});

describe("when the check itself cannot run", () => {
  it("answers 'unavailable', never 'ok', on RPC errors and unexpected answers", async () => {
    const tx = buildTransaction(taker, usualSwap(taker, AAPLX.mint));
    const good = fakeRpc(goodOutcome(usdcSwap)).rpc;
    const broken: ((method: string) => unknown)[] = [
      () => Promise.reject(new Error("down")),
      () => null,
      () => ({ value: [] }),
      (m) => (m === "simulateTransaction" ? { value: {} } : undefined),
      (m) => (m === "simulateTransaction" ? { value: { err: null, accounts: null } } : undefined),
      (m) => (m === "simulateTransaction" ? { value: { err: null, accounts: [{ owner: "x" }] } } : undefined),
    ];
    for (const answer of broken) {
      const verifier = createTransactionVerifier(async (method, params) => (await answer(method)) ?? (answer === broken[1] ? null : good(method, params)));
      expect(await verifier.verify(tx, usdcSwap, FEE_CAP)).toEqual({ state: "unavailable" });
    }
  });

  it("tries again when the wallet changed around the test run, and gives up if it keeps changing", async () => {
    const tx = buildTransaction(taker, usualSwap(taker, AAPLX.mint));
    const run = async (changes: number) => {
      const world = goodOutcome(usdcSwap);
      const { rpc, methods } = fakeRpc(world);
      let left = changes;
      const verifier = createTransactionVerifier(async (method, params) => {
        const answer = await rpc(method, params);
        // A deposit of 5 USDC arrives just after the simulation ran on the old balance.
        if (method === "simulateTransaction" && left-- > 0) {
          for (const list of [world.before, world.after]) {
            const i = list.findIndex((a) => a.address === TAKER_USDC);
            const paid = list === world.after ? usdcSwap.inAmount : BigInt(0);
            list[i] = usdcHolding(BigInt(500_000_000 + 5_000_000 * (changes - left)) - paid);
          }
        }
        return answer;
      });
      return { result: await verifier.verify(tx, usdcSwap, FEE_CAP), simulations: methods.filter((m) => m === "simulateTransaction").length };
    };
    expect(await run(1)).toEqual({ result: { state: "ok", received: "7000000" }, simulations: 2 });
    expect(await run(99)).toEqual({ result: { state: "unavailable" }, simulations: 3 });
  });

  it("refuses cut short, padded or unsupported transactions", async () => {
    const tx = buildTransaction(taker, usualSwap(taker, AAPLX.mint));
    const { message } = splitTransaction(tx);
    for (let n = 0; n < message.length; n++) expect(() => decodeMessage(message.slice(0, n)), String(n)).toThrow(TransactionParseError);
    expect(() => decodeMessage(Uint8Array.from([...message, 0]))).toThrow(TransactionParseError);
    expect(() => decodeMessage(Object.assign(message.slice(), { 0: 0x81 }))).toThrow(TransactionParseError);
    const verifier = createTransactionVerifier(fakeRpc(goodOutcome(usdcSwap)).rpc);
    expect(await verifier.verify(tx.slice(0, 90), usdcSwap, FEE_CAP)).toMatchObject({ state: "rejected" });
  });
});
