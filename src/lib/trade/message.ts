import { base58Encode } from "./bytes";
import { readCompactU16, TransactionParseError } from "./transaction";

/**
 * Full decoder for the message part of a Solana transaction (legacy and
 * version 0), so an order can be inspected before anyone is asked to sign it.
 * Strict: every byte must be accounted for, and anything unusual is refused.
 */

export interface DecodedInstruction {
  programIndex: number;
  accounts: number[];
  data: Uint8Array;
}

export interface AddressTableLookup {
  table: string;
  writable: number[];
  readonly: number[];
}

export interface DecodedMessage {
  version: "legacy" | 0;
  requiredSignatures: number;
  readonlySigned: number;
  readonlyUnsigned: number;
  staticKeys: string[];
  instructions: DecodedInstruction[];
  lookups: AddressTableLookup[];
}

export function decodeMessage(bytes: Uint8Array): DecodedMessage {
  let at = 0;
  const take = (n: number): Uint8Array => {
    if (at + n > bytes.length) throw new TransactionParseError("message is cut short");
    const out = bytes.slice(at, at + n);
    at += n;
    return out;
  };
  const byte = () => take(1)[0];
  const length = () => {
    const { value, next } = readCompactU16(bytes, at);
    at = next;
    return value;
  };
  const indexes = () => [...take(length())];

  let version: DecodedMessage["version"] = "legacy";
  if (bytes.length > 0 && (bytes[0] & 0x80) !== 0) {
    if ((byte() & 0x7f) !== 0) throw new TransactionParseError("unsupported transaction version");
    version = 0;
  }
  const requiredSignatures = byte();
  const readonlySigned = byte();
  const readonlyUnsigned = byte();
  const staticKeys = Array.from({ length: length() }, () => base58Encode(take(32)));
  if (requiredSignatures === 0 || readonlySigned >= requiredSignatures || requiredSignatures + readonlyUnsigned > staticKeys.length) {
    throw new TransactionParseError("invalid message header");
  }
  take(32); // recent blockhash
  const instructions = Array.from({ length: length() }, (): DecodedInstruction => ({ programIndex: byte(), accounts: indexes(), data: take(length()) }));
  const lookups = version === 0 ? Array.from({ length: length() }, (): AddressTableLookup => ({ table: base58Encode(take(32)), writable: indexes(), readonly: indexes() })) : [];
  if (at !== bytes.length) throw new TransactionParseError("unexpected extra data");

  const total = staticKeys.length + lookups.reduce((n, l) => n + l.writable.length + l.readonly.length, 0);
  for (const ix of instructions) {
    // Programs must be listed in the message itself, never loaded from a table.
    if (ix.programIndex === 0 || ix.programIndex >= staticKeys.length || ix.accounts.some((a) => a >= total)) {
      throw new TransactionParseError("an instruction points at a missing account");
    }
  }
  return { version, requiredSignatures, readonlySigned, readonlyUnsigned, staticKeys, instructions, lookups };
}

export interface ResolvedInstruction {
  program: string;
  accounts: string[];
  data: Uint8Array;
}

export interface ResolvedMessage {
  signers: string[];
  /** Every account the transaction is able to change. */
  writable: string[];
  instructions: ResolvedInstruction[];
}

/** Replace every index with its address. `tables` holds the contents of each lookup table the message uses. */
export function resolveMessage(message: DecodedMessage, tables: ReadonlyMap<string, readonly string[]>): ResolvedMessage {
  const load = (table: string, index: number): string => {
    const address = tables.get(table)?.[index];
    if (address === undefined) throw new TransactionParseError("an address table entry is missing");
    return address;
  };
  const { staticKeys, requiredSignatures: signed, readonlySigned, readonlyUnsigned } = message;
  const loadedWritable = message.lookups.flatMap((l) => l.writable.map((i) => load(l.table, i)));
  const keys = [...staticKeys, ...loadedWritable, ...message.lookups.flatMap((l) => l.readonly.map((i) => load(l.table, i)))];
  if (new Set(keys).size !== keys.length) throw new TransactionParseError("an account is listed twice");
  const writable = staticKeys.filter((_, i) => (i < signed ? i < signed - readonlySigned : i < staticKeys.length - readonlyUnsigned));
  return {
    signers: staticKeys.slice(0, signed),
    writable: [...writable, ...loadedWritable],
    instructions: message.instructions.map((ix) => ({ program: keys[ix.programIndex], accounts: ix.accounts.map((a) => keys[a]), data: ix.data })),
  };
}

/** Addresses in an Address Lookup Table account. Layout: 56-byte header, then 32 bytes per address. */
export function parseLookupTable(data: Uint8Array): string[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (data.length < 56 || (data.length - 56) % 32 !== 0 || view.getUint32(0, true) !== 1) throw new TransactionParseError("address table could not be read");
  // A deactivated table can stop resolving at any moment, so it is not trusted.
  if (view.getBigUint64(4, true) !== BigInt("0xffffffffffffffff")) throw new TransactionParseError("address table is being closed");
  return Array.from({ length: (data.length - 56) / 32 }, (_, i) => base58Encode(data.subarray(56 + i * 32, 88 + i * 32)));
}
