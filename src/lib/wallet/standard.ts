/**
 * Minimal Wallet Standard support for Solana wallets, implemented directly
 * from the protocol (@wallet-standard/app 1.1.1 and
 * @solana/wallet-standard-features 1.5.0 define it; read December 10, 2026)
 * instead of adding a wallet-adapter dependency.
 *
 * Discovery: the app dispatches `wallet-standard:app-ready` with a
 * `{ register }` API and listens for `wallet-standard:register-wallet`, whose
 * detail is a callback that receives the same API. Wallets register
 * themselves; nothing is requested from the user until they press Connect.
 *
 * Gekko Studio uses only: standard:connect, standard:disconnect,
 * standard:events and solana:signTransaction. It never asks for, stores or
 * sees a private key or seed phrase; the wallet signs.
 */

export const SOLANA_MAINNET = "solana:mainnet";
export const CONNECT = "standard:connect";
export const DISCONNECT = "standard:disconnect";
export const EVENTS = "standard:events";
export const SIGN_TRANSACTION = "solana:signTransaction";

export interface WalletAccount {
  readonly address: string;
  readonly publicKey: Uint8Array;
  readonly chains: readonly string[];
  readonly features: readonly string[];
  readonly label?: string;
}

export interface StandardWallet {
  readonly version: string;
  readonly name: string;
  readonly icon: string;
  readonly chains: readonly string[];
  readonly features: Readonly<Record<string, unknown>>;
  readonly accounts: readonly WalletAccount[];
}

interface ConnectFeature {
  connect(input?: { silent?: boolean }): Promise<{ accounts: readonly WalletAccount[] }>;
}
interface DisconnectFeature {
  disconnect(): Promise<void>;
}
interface EventsFeature {
  on(event: "change", listener: (properties: { accounts?: readonly WalletAccount[] }) => void): () => void;
}
interface SignTransactionFeature {
  supportedTransactionVersions: readonly ("legacy" | 0 | 1)[];
  signTransaction(...inputs: { account: WalletAccount; transaction: Uint8Array; chain?: string }[]): Promise<readonly { signedTransaction: Uint8Array }[]>;
}

function feature<T>(wallet: StandardWallet, name: string): T | null {
  const f = wallet.features[name];
  return typeof f === "object" && f !== null ? (f as T) : null;
}

/** A wallet Gekko Studio can use: Solana mainnet, connect and transaction signing. */
export function isSupportedWallet(wallet: StandardWallet): boolean {
  return (
    wallet.chains.includes(SOLANA_MAINNET) &&
    typeof feature<ConnectFeature>(wallet, CONNECT)?.connect === "function" &&
    typeof feature<SignTransactionFeature>(wallet, SIGN_TRANSACTION)?.signTransaction === "function"
  );
}

/** Wallets that registered but cannot be used here (e.g. other chains only). */
export function isOtherWallet(wallet: StandardWallet): boolean {
  return !isSupportedWallet(wallet);
}

// ---- Registry --------------------------------------------------------------

export interface WalletRegistry {
  get(): readonly StandardWallet[];
  subscribe(listener: () => void): () => void;
}

/** Create the registry on an event target (window in the app; a test target in tests). */
export function createWalletRegistry(target: EventTarget): WalletRegistry {
  const registered = new Set<StandardWallet>();
  let snapshot: readonly StandardWallet[] = [];
  const listeners = new Set<() => void>();
  const notify = () => {
    snapshot = [...registered];
    listeners.forEach((l) => l());
  };
  const api = Object.freeze({
    register(...wallets: StandardWallet[]) {
      const fresh = wallets.filter((w) => !registered.has(w));
      fresh.forEach((w) => registered.add(w));
      if (fresh.length) notify();
      return () => {
        fresh.forEach((w) => registered.delete(w));
        notify();
      };
    },
  });
  target.addEventListener("wallet-standard:register-wallet", (event) => {
    const callback = (event as CustomEvent<unknown>).detail;
    if (typeof callback === "function") {
      try {
        callback(api);
      } catch {
        // A faulty wallet must not break the page.
      }
    }
  });
  target.dispatchEvent(new CustomEvent("wallet-standard:app-ready", { detail: api }));
  return {
    get: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

let browserRegistry: WalletRegistry | null = null;

export function getBrowserWalletRegistry(): WalletRegistry | null {
  if (typeof window === "undefined") return null;
  browserRegistry ??= createWalletRegistry(window);
  return browserRegistry;
}

// ---- Actions ---------------------------------------------------------------

export type WalletErrorKind = "rejected" | "failed";

export class WalletActionError extends Error {
  readonly kind: WalletErrorKind;
  constructor(kind: WalletErrorKind, message: string) {
    super(message);
    this.name = "WalletActionError";
    this.kind = kind;
  }
}

/** Wallets report a user's refusal in different ways (EIP-1193-style 4001, names, messages). */
export function classifyWalletError(error: unknown): WalletErrorKind {
  if (typeof error === "object" && error !== null) {
    const e = error as { code?: unknown; name?: unknown; message?: unknown };
    if (e.code === 4001) return "rejected";
    const text = `${typeof e.name === "string" ? e.name : ""} ${typeof e.message === "string" ? e.message : ""}`;
    if (/reject|denied|declin|cancel/i.test(text)) return "rejected";
  }
  return "failed";
}

export type ConnectResult =
  | { ok: true; account: WalletAccount }
  | { ok: false; reason: "rejected" | "failed" | "no-account" | "wrong-network" };

export async function connectWallet(wallet: StandardWallet): Promise<ConnectResult> {
  const f = feature<ConnectFeature>(wallet, CONNECT);
  if (!f) return { ok: false, reason: "failed" };
  let accounts: readonly WalletAccount[];
  try {
    ({ accounts } = await f.connect());
  } catch (error) {
    return { ok: false, reason: classifyWalletError(error) };
  }
  return pickAccount(accounts);
}

/** First account usable on Solana mainnet. */
export function pickAccount(accounts: readonly WalletAccount[] | undefined): ConnectResult {
  if (!accounts || accounts.length === 0) return { ok: false, reason: "no-account" };
  const mainnet = accounts.find((a) => a.chains.includes(SOLANA_MAINNET));
  return mainnet ? { ok: true, account: mainnet } : { ok: false, reason: "wrong-network" };
}

export async function disconnectWallet(wallet: StandardWallet): Promise<void> {
  const f = feature<DisconnectFeature>(wallet, DISCONNECT);
  if (!f) return;
  try {
    await f.disconnect();
  } catch {
    // The app forgets the account either way.
  }
}

export function onWalletChange(wallet: StandardWallet, listener: (accounts: readonly WalletAccount[] | undefined) => void): () => void {
  const f = feature<EventsFeature>(wallet, EVENTS);
  if (!f) return () => {};
  return f.on("change", (properties) => listener(properties.accounts));
}

export function supportsTransactionVersion(wallet: StandardWallet, version: number | null): boolean {
  const f = feature<SignTransactionFeature>(wallet, SIGN_TRANSACTION);
  if (!f || !Array.isArray(f.supportedTransactionVersions)) return false;
  return f.supportedTransactionVersions.includes(version === 1 ? 1 : 0);
}

/**
 * Ask the wallet to sign. Only ever called from an explicit user action on
 * the review step. Throws WalletActionError("rejected") when the user refuses.
 */
export async function signTransaction(wallet: StandardWallet, account: WalletAccount, transaction: Uint8Array): Promise<Uint8Array> {
  const f = feature<SignTransactionFeature>(wallet, SIGN_TRANSACTION);
  if (!f) throw new WalletActionError("failed", "This wallet cannot sign Solana transactions.");
  let outputs: readonly { signedTransaction: Uint8Array }[];
  try {
    outputs = await f.signTransaction({ account, transaction, chain: SOLANA_MAINNET });
  } catch (error) {
    const kind = classifyWalletError(error);
    throw new WalletActionError(kind, kind === "rejected" ? "You declined the signature request." : "The wallet could not sign the transaction.");
  }
  const signed = outputs[0]?.signedTransaction;
  if (!(signed instanceof Uint8Array) || signed.length === 0) {
    throw new WalletActionError("failed", "The wallet returned no signed transaction.");
  }
  return signed;
}

/** "7xKX…9fGh" for display; always available in full on request. */
export function shortAddress(address: string): string {
  return address.length > 10 ? `${address.slice(0, 4)}…${address.slice(-4)}` : address;
}
