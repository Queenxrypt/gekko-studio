import "server-only";

import { createHash, createPublicKey, verify } from "node:crypto";
import type { ParsedTransaction } from "./transaction";

/** Fingerprint of the exact message a wallet signs. */
export function messageHash(message: Uint8Array): string {
  return createHash("sha256").update(message).digest("hex");
}

/** DER prefix that turns a raw 32-byte Ed25519 key into an SPKI public key. */
const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

/** True only when `wallet` is a required signer and its signature over this message is valid. */
export function isSignedBy(tx: ParsedTransaction, wallet: string): boolean {
  const index = tx.signers.findIndex((s) => s.address === wallet);
  if (index < 0) return false;
  try {
    const key = createPublicKey({ key: Buffer.concat([ED25519_SPKI_PREFIX, tx.signers[index].key]), format: "der", type: "spki" });
    return verify(null, tx.message, key, tx.signatures[index]);
  } catch {
    return false;
  }
}
