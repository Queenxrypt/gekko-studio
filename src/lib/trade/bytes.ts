/**
 * Byte helpers for moving a Jupiter transaction between base64 (API) and raw
 * bytes (wallet), and for reading the transaction signature from signed
 * bytes. No key material is handled here: wallets sign, Gekko Studio never
 * sees private keys.
 */

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function base64ToBytes(base64: string): Uint8Array {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64) || base64.length % 4 !== 0) throw new Error("Invalid base64");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function base58Encode(bytes: Uint8Array): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  let value = BigInt(0);
  for (const b of bytes) value = value * BigInt(256) + BigInt(b);
  let out = "";
  const base = BigInt(58);
  while (value > BigInt(0)) {
    out = ALPHABET[Number(value % base)] + out;
    value /= base;
  }
  return "1".repeat(zeros) + out;
}

/**
 * The transaction signature is the first signature in the serialized
 * transaction (the fee payer's): compact-u16 count, then 64-byte signatures.
 * Returns null when the bytes are too short or the first signature is empty
 * (all zeros, i.e. unsigned).
 */
export function firstSignature(signedTx: Uint8Array): string | null {
  let count = 0;
  let offset = 0;
  for (let shift = 0; shift < 21; shift += 7) {
    if (offset >= signedTx.length) return null;
    const byte = signedTx[offset++];
    count |= (byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) break;
  }
  if (count < 1 || signedTx.length < offset + 64) return null;
  const sig = signedTx.subarray(offset, offset + 64);
  if (sig.every((b) => b === 0)) return null;
  return base58Encode(sig);
}

const SIGNATURE = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;

export function isSignature(value: unknown): value is string {
  return typeof value === "string" && SIGNATURE.test(value);
}

export function explorerTxUrl(signature: string): string {
  return `https://explorer.solana.com/tx/${signature}`;
}
