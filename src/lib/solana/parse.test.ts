import { describe, expect, it } from "vitest";
import { parseLamports, parseSignatureStatus, parseTokenAccounts, RpcParseError } from "./parse";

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
