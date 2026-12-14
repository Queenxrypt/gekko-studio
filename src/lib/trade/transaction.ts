import { base58Encode } from "./bytes";

/**
 * Minimal reader for a serialized Solana transaction: signatures, then the
 * message they sign. Used to prove that what a wallet signed is exactly what
 * was reviewed. Legacy and version 0 only; any other layout is refused.
 */

export class TransactionParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransactionParseError";
  }
}

/** Solana's variable-length number: 7 bits per byte, at most 3 bytes. */
export function readCompactU16(bytes: Uint8Array, at: number): { value: number; next: number } {
  let value = 0;
  for (let i = 0; i < 3; i++) {
    const byte = bytes[at + i];
    if (byte === undefined) throw new TransactionParseError("transaction is cut short");
    value |= (byte & 0x7f) << (7 * i);
    if ((byte & 0x80) === 0) return { value, next: at + i + 1 };
  }
  throw new TransactionParseError("invalid length");
}

/** Split into signatures and the signed message. Does not interpret the message. */
export function splitTransaction(bytes: Uint8Array): { signatures: Uint8Array[]; message: Uint8Array } {
  // A signature count is always below 128. A set high bit is a newer layout (version 1), which is not supported.
  if (bytes.length === 0 || (bytes[0] & 0x80) !== 0) throw new TransactionParseError("unsupported transaction layout");
  const { value: count, next } = readCompactU16(bytes, 0);
  const start = next + count * 64;
  if (count === 0 || bytes.length <= start) throw new TransactionParseError("transaction is cut short");
  return {
    signatures: Array.from({ length: count }, (_, i) => bytes.slice(next + i * 64, next + (i + 1) * 64)),
    message: bytes.slice(start),
  };
}

export interface ParsedTransaction {
  signatures: Uint8Array[];
  message: Uint8Array;
  /** Required signers in order: raw keys and base58 addresses. signers[i] signs signatures[i]. */
  signers: { key: Uint8Array; address: string }[];
}

export function parseTransaction(bytes: Uint8Array): ParsedTransaction {
  const { signatures, message } = splitTransaction(bytes);
  let at = 0;
  if ((message[0] & 0x80) !== 0) {
    if ((message[0] & 0x7f) !== 0) throw new TransactionParseError("unsupported transaction version");
    at = 1;
  }
  const required = message[at];
  const accounts = readCompactU16(message, at + 3);
  if (required === undefined || required !== signatures.length || accounts.value < required) {
    throw new TransactionParseError("signer count does not match");
  }
  if (message.length < accounts.next + accounts.value * 32) throw new TransactionParseError("transaction is cut short");
  return {
    signatures,
    message,
    signers: Array.from({ length: required }, (_, i) => {
      const key = message.slice(accounts.next + i * 32, accounts.next + (i + 1) * 32);
      return { key, address: base58Encode(key) };
    }),
  };
}

export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
