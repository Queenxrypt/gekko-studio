import { isRawAmount, parseExactDecimal } from "./decimal";
import { activeMultiplier, type ScaledUiConfig } from "./scaled";

/**
 * Onchain state of a product mint, read together with the Clock sysvar in
 * one getMultipleAccounts call (jsonParsed encoding) so both describe the
 * same slot (PRODUCT_SPEC.md §9.3). Browser-safe: parsing only.
 */

export const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
export const CLOCK_SYSVAR = "SysvarC1ock11111111111111111111111111111111";

export interface MintExtension {
  /** Extension name as returned by the RPC, e.g. "permanentDelegate". */
  name: string;
  state: Record<string, unknown>;
}

export interface TokenState {
  mint: string;
  program: "token" | "token-2022";
  decimals: number;
  supply: string;
  isInitialized: boolean;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  extensions: MintExtension[];
  scaledUi: ScaledUiConfig | null;
  /** Multiplier in force at `unixTimestamp`, or null without the extension. */
  multiplier: string | null;
  /** True when the pausable extension reports paused. */
  paused: boolean;
  /** "initialized" | "frozen" from defaultAccountState, or null without it. */
  defaultAccountState: string | null;
  /** Clock values from the same response. */
  slot: number;
  unixTimestamp: number;
  /** When the server read this (ISO). */
  readAt: string;
}

export class TokenStateParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TokenStateParseError";
  }
}

function obj(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TokenStateParseError(`${what} is not an object`);
  }
  return value as Record<string, unknown>;
}

function str(value: unknown, what: string): string {
  if (typeof value !== "string") throw new TokenStateParseError(`${what} is not a string`);
  return value;
}

function int(value: unknown, what: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new TokenStateParseError(`${what} is not an integer`);
  }
  return value;
}

function multiplierText(value: unknown, what: string): string {
  const text = typeof value === "number" ? String(value) : str(value, what);
  if (!parseExactDecimal(text)) throw new TokenStateParseError(`${what} is not a decimal`);
  return text;
}

/**
 * Parse the `result` of getMultipleAccounts([mint, CLOCK_SYSVAR],
 * {encoding: "jsonParsed"}). Throws TokenStateParseError on any unexpected
 * shape; callers treat that as "token state unavailable".
 */
export function parseTokenState(mint: string, result: unknown, readAt: string): TokenState {
  const body = obj(result, "result");
  const values = body.value;
  if (!Array.isArray(values) || values.length !== 2) throw new TokenStateParseError("expected two accounts");
  const [mintAccount, clockAccount] = values;
  if (mintAccount === null) throw new TokenStateParseError("mint account not found");

  const account = obj(mintAccount, "mint account");
  const owner = str(account.owner, "owner");
  if (owner !== TOKEN_PROGRAM && owner !== TOKEN_2022_PROGRAM) {
    throw new TokenStateParseError("mint is not owned by a token program");
  }
  const data = obj(account.data, "mint data");
  const parsed = obj(data.parsed, "parsed mint");
  if (parsed.type !== "mint") throw new TokenStateParseError("account is not a mint");
  const info = obj(parsed.info, "mint info");

  const decimals = int(info.decimals, "decimals");
  if (decimals < 0 || decimals > 18) throw new TokenStateParseError("decimals out of range");
  const supply = str(info.supply, "supply");
  if (!isRawAmount(supply)) throw new TokenStateParseError("supply is not a raw amount");

  const rawExtensions = info.extensions === undefined ? [] : info.extensions;
  if (!Array.isArray(rawExtensions)) throw new TokenStateParseError("extensions is not a list");
  const extensions: MintExtension[] = rawExtensions.map((e, i) => {
    const ext = obj(e, `extension ${i}`);
    return {
      name: str(ext.extension, `extension ${i} name`),
      state: ext.state === undefined ? {} : obj(ext.state, `extension ${i} state`),
    };
  });

  const clock = obj(obj(obj(obj(clockAccount, "clock").data, "clock data").parsed, "clock parsed").info, "clock info");
  const slot = int(clock.slot, "clock slot");
  const unixTimestamp = int(clock.unixTimestamp, "clock unixTimestamp");

  const scaledExt = extensions.find((e) => e.name === "scaledUiAmountConfig");
  const scaledUi: ScaledUiConfig | null = scaledExt
    ? {
        multiplier: multiplierText(scaledExt.state.multiplier, "multiplier"),
        newMultiplier: multiplierText(scaledExt.state.newMultiplier, "newMultiplier"),
        newMultiplierEffectiveTimestamp: int(scaledExt.state.newMultiplierEffectiveTimestamp, "effective timestamp"),
      }
    : null;

  const pausable = extensions.find((e) => e.name === "pausableConfig");
  const defaultState = extensions.find((e) => e.name === "defaultAccountState");

  return {
    mint,
    program: owner === TOKEN_2022_PROGRAM ? "token-2022" : "token",
    decimals,
    supply,
    isInitialized: info.isInitialized === true,
    mintAuthority: typeof info.mintAuthority === "string" ? info.mintAuthority : null,
    freezeAuthority: typeof info.freezeAuthority === "string" ? info.freezeAuthority : null,
    extensions,
    scaledUi,
    multiplier: scaledUi ? activeMultiplier(scaledUi, unixTimestamp) : null,
    paused: pausable?.state.paused === true,
    defaultAccountState: defaultState ? str(defaultState.state.accountState, "accountState") : null,
    slot,
    unixTimestamp,
    readAt,
  };
}
