import type { MintExtension, TokenState } from "./token-state";

/**
 * What a mint's authorities and extensions can do, read from live onchain
 * state (purchase check G2). Each control names the address that holds it.
 * A power existing is not a reason to refuse a purchase: issuers of regulated
 * tokens normally keep them. It is a reason to tell the buyer.
 */

export type ControlSeverity =
  | "info" // no holder or purchase impact now, and nobody can change that through this control
  | "disclose" // someone holds a power over the token: the buyer must be told
  | "unknown" // could not be read, or is not recognised or supported: no purchase until it is understood
  | "blocks"; // a purchase could not work or be used

export interface TokenControl {
  key: string;
  severity: ControlSeverity;
  /** Address that holds the power, or null when none is set. */
  authority: string | null;
  /** What the control can do, in plain language. */
  text: string;
}

const KNOWN_INFO: Readonly<Record<string, string>> = {
  metadataPointer: "Token name and symbol are stored on the mint.",
  tokenMetadata: "Token name and symbol are stored on the mint.",
  confidentialTransferMint: "Confidential transfers are configured. Ordinary transfers are unaffected.",
};

/** A string address, null when explicitly unset, or undefined when the field is missing or malformed. */
function address(ext: MintExtension, field: string): string | null | undefined {
  const v = ext.state[field];
  if (v === null) return null;
  return typeof v === "string" && v !== "" ? v : undefined;
}

interface TransferFee {
  epoch: number;
  bps: number;
  max: string;
}

function readFee(value: unknown): TransferFee | null {
  if (typeof value !== "object" || value === null) return null;
  const f = value as Record<string, unknown>;
  const whole = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;
  if (!whole(f.epoch) || !whole(f.transferFeeBasisPoints) || f.transferFeeBasisPoints > 10_000) return null;
  // maximumFee is a u64: large values lose precision as a JSON number, so it is kept as text for comparison only.
  if (typeof f.maximumFee !== "number" && typeof f.maximumFee !== "string") return null;
  return { epoch: f.epoch, bps: f.transferFeeBasisPoints, max: String(f.maximumFee) };
}

/**
 * The highest transfer fee (basis points) in force or scheduled, 0 without
 * the extension, or null when the settings could not be read.
 */
export function highestTransferFeeBps(token: TokenState): number | null {
  const ext = token.extensions.find((e) => e.name === "transferFeeConfig");
  if (!ext) return 0;
  const older = readFee(ext.state.olderTransferFee);
  const newer = readFee(ext.state.newerTransferFee);
  return older && newer ? Math.max(older.bps, newer.bps) : null;
}

/** Every control on the mint. Order is stable: program-level authorities first, then extensions as returned. */
export function readTokenControls(token: TokenState): TokenControl[] {
  const out: TokenControl[] = [];
  const add = (key: string, severity: ControlSeverity, text: string, authority: string | null = null) =>
    out.push({ key, severity, authority, text });
  const unreadable = (key: string, what: string) => add(key, "unknown", `${what} could not be read, so it is treated as unknown.`);

  add("program", "info", token.program === "token-2022" ? "Uses the Token-2022 program." : "Uses the original SPL Token program.");
  if (!token.isInitialized) add("not-initialized", "blocks", "The mint is not initialised.");
  if (token.mintAuthority) add("mint-authority", "disclose", "New tokens can be created.", token.mintAuthority);
  if (token.freezeAuthority) add("freeze-authority", "disclose", "Individual token accounts can be frozen.", token.freezeAuthority);

  for (const ext of token.extensions) {
    switch (ext.name) {
      case "permanentDelegate": {
        const delegate = address(ext, "delegate");
        if (delegate === undefined) unreadable("permanent-delegate", "The permanent delegate");
        else if (delegate) add("permanent-delegate", "disclose", "Tokens can be moved or burned from any holder’s account.", delegate);
        else add("permanent-delegate-unset", "info", "The permanent delegate setting exists but no address holds it.");
        break;
      }
      case "transferHook": {
        const program = address(ext, "programId");
        const authority = address(ext, "authority");
        if (program === undefined || authority === undefined) unreadable("transfer-hook", "The transfer hook");
        else if (program) add("transfer-hook-active", "unknown", `Every transfer also runs a separate program (${program}), which Gekko Studio does not support yet.`, authority);
        else if (authority) add("transfer-hook", "disclose", "No transfer hook runs now, but one can be added.", authority);
        else add("transfer-hook-unset", "info", "A transfer hook is configured but has no program and nobody can add one.");
        break;
      }
      case "pausableConfig": {
        const authority = address(ext, "authority");
        if (ext.state.paused === true) add("paused", "blocks", "Transfers are paused by the issuer right now.", authority ?? null);
        else if (ext.state.paused !== false || authority === undefined) unreadable("pausable", "The pause setting");
        else if (authority) add("pausable", "disclose", "All transfers can be paused. Not paused at this read.", authority);
        else add("pausable-unset", "info", "A pause setting exists but no address can use it. Not paused at this read.");
        break;
      }
      case "defaultAccountState":
        if (ext.state.accountState === "frozen") {
          // Whether that stops this buyer depends on their own account: decided in G3.
          add("default-frozen", "disclose", "New token accounts start frozen until the issuer approves them.");
        } else if (ext.state.accountState === "initialized") {
          add("default-initialized", "info", "New token accounts start usable (not frozen).");
        } else unreadable("default-account-state", "The starting state of new token accounts");
        break;
      case "scaledUiAmountConfig": {
        const authority = address(ext, "authority");
        const text = `Displayed amounts are raw amounts times a multiplier (currently ${token.multiplier ?? "unknown"}). Gekko Studio applies it.`;
        if (authority === undefined) unreadable("scaled-ui-authority", "Who controls the amount multiplier");
        else if (authority) add("scaled-ui-authority", "disclose", `${text} The multiplier can be changed.`, authority);
        else add("scaled-ui-fixed", "info", text);
        break;
      }
      case "transferFeeConfig": {
        const older = readFee(ext.state.olderTransferFee);
        const newer = readFee(ext.state.newerTransferFee);
        const setter = address(ext, "transferFeeConfigAuthority");
        const withdraw = address(ext, "withdrawWithheldAuthority");
        if (!older || !newer || setter === undefined || withdraw === undefined) {
          unreadable("transfer-fee", "The transfer fee setting");
          break;
        }
        const fee = `${newer.bps / 100}%`;
        const next = older.bps !== newer.bps || older.max !== newer.max ? ` A change is recorded from ${older.bps / 100}% to ${fee} at epoch ${newer.epoch}.` : "";
        add(
          "transfer-fee",
          "disclose",
          `A fee can be taken from every transfer. Fee setting at this read: ${fee}.${next}${setter ? " It can be changed." : ""}`,
          setter,
        );
        break;
      }
      case "mintCloseAuthority": {
        const authority = address(ext, "closeAuthority");
        if (authority === undefined) unreadable("mint-close", "The mint close setting");
        else if (authority) add("mint-close", "disclose", "The mint can be closed once no tokens exist.", authority);
        else add("mint-close-unset", "info", "A mint close setting exists but no address can use it.");
        break;
      }
      case "confidentialTransferFeeConfig": {
        const authority = address(ext, "authority");
        if (authority === undefined) unreadable("confidential-transfer-fee", "The confidential transfer fee setting");
        else add("confidential-transfer-fee", authority ? "disclose" : "info", "Fees on confidential transfers are configured.", authority);
        break;
      }
      case "nonTransferable":
        add("non-transferable", "blocks", "The token cannot be transferred.");
        break;
      default:
        if (Object.hasOwn(KNOWN_INFO, ext.name)) add(ext.name, "info", KNOWN_INFO[ext.name]);
        else add(`unknown:${ext.name}`, "unknown", `Extension “${ext.name}” is not recognised by Gekko Studio.`);
    }
  }
  return out;
}
