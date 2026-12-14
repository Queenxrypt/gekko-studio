import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { signTransactionWith, testWallet, unsignedTransaction } from "./purchase-test-fixtures";
import { parseTransaction, TransactionParseError } from "./transaction";
import { isSignedBy, messageHash } from "./transaction.server";

const wallet = testWallet();
const other = testWallet();

describe("transaction reader", () => {
  it("reads signers and checks real Ed25519 signatures", () => {
    const tx = unsignedTransaction([other, wallet]);
    expect(parseTransaction(tx).signers.map((s) => s.address)).toEqual([other.address, wallet.address]);
    expect(isSignedBy(parseTransaction(tx), wallet.address)).toBe(false);
    const signed = parseTransaction(signTransactionWith(tx, wallet, 1));
    expect(isSignedBy(signed, wallet.address)).toBe(true);
    expect(isSignedBy(signed, other.address)).toBe(false);
    expect(isSignedBy(signed, testWallet().address)).toBe(false);
  });

  it("reads a legacy message", () => {
    const v0 = unsignedTransaction([wallet]);
    const legacy = Uint8Array.from([...v0.subarray(0, 65), ...v0.subarray(66)]);
    expect(parseTransaction(legacy).signers[0].address).toBe(wallet.address);
  });

  it("gives the same fingerprint after signing and another for any changed byte", () => {
    const tx = unsignedTransaction([wallet]);
    const hash = messageHash(parseTransaction(tx).message);
    expect(messageHash(parseTransaction(signTransactionWith(tx, wallet)).message)).toBe(hash);
    for (let i = 65 + 1 + 4 + 32; i < tx.length; i++) {
      const changed = tx.slice();
      changed[i] ^= 1;
      expect(messageHash(parseTransaction(changed).message)).not.toBe(hash);
    }
  });

  it("refuses empty, cut short, unsupported or inconsistent transactions", () => {
    const tx = unsignedTransaction([wallet]);
    const edit = (i: number, v: number) => Object.assign(tx.slice(), { [i]: v });
    for (const bad of [new Uint8Array(), tx.slice(0, 60), tx.slice(0, 80), edit(0, 0), edit(0, 0x81), edit(65, 0x81), edit(66, 2)]) {
      expect(() => parseTransaction(bad)).toThrow(TransactionParseError);
    }
  });
});
