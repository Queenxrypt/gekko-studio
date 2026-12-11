import { describe, expect, it } from "vitest";
import { CAPTURED_EMPTY_OWNER, RPC_EMPTY_TOKEN2022_ACCOUNTS, RPC_EMPTY_TOKEN_ACCOUNTS } from "@/lib/portfolio/test-fixtures";
import { parseLamports, parseOwnerTokenAccounts, parseSignatureStatus, parseTokenAccounts, RpcParseError } from "./parse";

const MINT = "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp";
const account = (amount: string, state: string, mint = MINT) => ({
  pubkey: "acc",
  account: { data: { parsed: { info: { mint, state, tokenAmount: { amount, decimals: 8, uiAmountString: "ignored" } } } } },
});

describe("Solana RPC parsing", () => {
  it("reads lamports", () => {
    expect(parseLamports({ context: { slot: 1 }, value: 1500000000 })).toBe("1500000000");
    expect(() => parseLamports({ value: -1 })).toThrow(RpcParseError);
  });

  it("sums raw token amounts and reports account state", () => {
    expect(parseTokenAccounts({ value: [] }, MINT)).toEqual({ totalRaw: "0", account: { state: "none" } });
    expect(parseTokenAccounts({ value: [account("100", "initialized"), account("50", "initialized")] }, MINT)).toEqual({
      totalRaw: "150",
      account: { state: "exists", frozen: false },
    });
    expect(parseTokenAccounts({ value: [account("1", "frozen")] }, MINT).account).toEqual({ state: "exists", frozen: true });
  });

  it("rejects other mints, unknown states and bad amounts", () => {
    expect(() => parseTokenAccounts({ value: [account("1", "initialized", "Other")] }, MINT)).toThrow(RpcParseError);
    expect(() => parseTokenAccounts({ value: [account("1", "weird")] }, MINT)).toThrow(RpcParseError);
    expect(() => parseTokenAccounts({ value: [account("1.5", "initialized")] }, MINT)).toThrow(RpcParseError);
  });

  it("reads signature status, treating an error as failed", () => {
    expect(parseSignatureStatus({ value: [null] })).toEqual({ state: "not-found" });
    expect(parseSignatureStatus({ value: [{ slot: 5, err: null, confirmationStatus: "confirmed" }] })).toEqual({ state: "confirmed", slot: 5 });
    expect(parseSignatureStatus({ value: [{ slot: 5, err: { InstructionError: [0, "x"] }, confirmationStatus: "confirmed" }] })).toEqual({ state: "failed", slot: 5 });
    expect(() => parseSignatureStatus({ value: [] })).toThrow(RpcParseError);
  });
});

describe("parseOwnerTokenAccounts", () => {
  const OWNER = CAPTURED_EMPTY_OWNER;
  const T22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
  const AAPLX = "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp";
  const OTHER = "9wFFyRfZBsuAha4YcuxcXLKwMxJR43S7fPfQLusDBzvT";
  // Constructed entries in the jsonParsed getTokenAccountsByOwner shape (not captured: no real wallet was read).
  const entry = (mint: string, amount: string, decimals: number, state = "initialized", owner = OWNER, program = T22) => ({
    pubkey: "11111111111111111111111111111111",
    account: {
      owner: program,
      lamports: 2039280,
      executable: false,
      data: { program: "spl-token-2022", space: 170, parsed: { type: "account", info: { mint, owner, state, isNative: false, tokenAmount: { amount, decimals, uiAmountString: "ignored" } } } },
    },
  });
  const result = (...entries: unknown[]) => ({ context: { slot: 1 }, value: entries });

  it("reads the captured empty-wallet responses as no holdings", () => {
    expect(parseOwnerTokenAccounts(RPC_EMPTY_TOKEN_ACCOUNTS, OWNER, "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA")).toEqual([]);
    expect(parseOwnerTokenAccounts(RPC_EMPTY_TOKEN2022_ACCOUNTS, OWNER, T22)).toEqual([]);
  });

  it("sums raw amounts per mint exactly, beyond float precision, and ignores the ui amount", () => {
    const out = parseOwnerTokenAccounts(result(entry(AAPLX, "9007199254740993", 8), entry(AAPLX, "1", 8), entry(OTHER, "0", 6, "frozen")), OWNER, T22);
    expect(out).toEqual([
      { mint: OTHER, totalRaw: "0", decimals: 6, accounts: 1, frozen: true },
      { mint: AAPLX, totalRaw: "9007199254740994", decimals: 8, accounts: 2, frozen: false },
    ]);
  });

  it("rejects accounts from another program or owner, unknown states and inconsistent decimals", () => {
    expect(() => parseOwnerTokenAccounts(result(entry(AAPLX, "1", 8, "initialized", OWNER, "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA")), OWNER, T22)).toThrow(RpcParseError);
    expect(() => parseOwnerTokenAccounts(result(entry(AAPLX, "1", 8, "initialized", OTHER)), OWNER, T22)).toThrow(/different owner/);
    expect(() => parseOwnerTokenAccounts(result(entry(AAPLX, "1", 8, "uninitialized")), OWNER, T22)).toThrow(/state/);
    expect(() => parseOwnerTokenAccounts(result(entry(AAPLX, "1", 8), entry(AAPLX, "1", 6)), OWNER, T22)).toThrow(/decimals/);
    expect(() => parseOwnerTokenAccounts(result(entry(AAPLX, "-1", 8)), OWNER, T22)).toThrow(/amount/);
    expect(() => parseOwnerTokenAccounts({ value: "x" }, OWNER, T22)).toThrow(RpcParseError);
  });
});
