import { describe, expect, it } from "vitest";
import { base58Encode, base64ToBytes, bytesToBase64, explorerTxUrl, firstSignature, isSignature } from "./bytes";

describe("base58Encode", () => {
  it("matches standard vectors", () => {
    expect(base58Encode(new TextEncoder().encode("Hello World"))).toBe("JxF12TrwUP45BMd");
    expect(base58Encode(new Uint8Array([0, 0, 1]))).toBe("112");
    expect(base58Encode(new Uint8Array(32))).toBe("11111111111111111111111111111111");
  });
});

describe("base64 round trip", () => {
  it("round-trips bytes and rejects invalid base64", () => {
    const bytes = new Uint8Array(70_000).map((_, i) => i % 256);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
    expect(() => base64ToBytes("not base64!")).toThrow();
  });
});

describe("firstSignature", () => {
  it("reads the fee payer's signature from signed transaction bytes", () => {
    const tx = new Uint8Array(1 + 64 + 10);
    tx[0] = 1;
    tx.fill(7, 1, 65);
    const sig = firstSignature(tx);
    expect(sig).toBe(base58Encode(tx.subarray(1, 65)));
    expect(isSignature(sig)).toBe(true);
    expect(explorerTxUrl(sig as string)).toBe(`https://explorer.solana.com/tx/${sig}`);
  });

  it("returns null for unsigned (all-zero) or truncated transactions", () => {
    const unsigned = new Uint8Array(1 + 64 + 10);
    unsigned[0] = 1;
    expect(firstSignature(unsigned)).toBeNull();
    expect(firstSignature(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(firstSignature(new Uint8Array([0]))).toBeNull();
  });
});
