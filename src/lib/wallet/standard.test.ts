import { describe, expect, it, vi } from "vitest";
import {
  classifyWalletError,
  connectWallet,
  createWalletRegistry,
  isSupportedWallet,
  pickAccount,
  shortAddress,
  signTransaction,
  supportsTransactionVersion,
  WalletActionError,
  type StandardWallet,
  type WalletAccount,
} from "./standard";

// Test-only fake wallets implementing the Wallet Standard shape. No keys are involved.
const ADDRESS = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
const account = (chains: string[] = ["solana:mainnet"]): WalletAccount => ({ address: ADDRESS, publicKey: new Uint8Array(32), chains, features: [] });

function fakeWallet(overrides: Partial<Record<string, unknown>> = {}, chains = ["solana:mainnet"]): StandardWallet {
  return {
    version: "1.0.0",
    name: "Test Wallet",
    icon: "data:image/svg+xml;base64,AA==",
    chains,
    accounts: [],
    features: {
      "standard:connect": { version: "1.0.0", connect: vi.fn(async () => ({ accounts: [account()] })) },
      "solana:signTransaction": {
        version: "1.0.0",
        supportedTransactionVersions: ["legacy", 0],
        signTransaction: vi.fn(async (input: { transaction: Uint8Array }) => [{ signedTransaction: input.transaction }]),
      },
      ...overrides,
    },
  };
}

describe("wallet registry (Wallet Standard discovery)", () => {
  it("registers wallets that announce themselves before or after the app is ready", () => {
    const target = new EventTarget();
    const early = fakeWallet();
    target.addEventListener("wallet-standard:app-ready", (e) => (e as CustomEvent<{ register: (w: StandardWallet) => void }>).detail.register(early));
    const registry = createWalletRegistry(target);
    expect(registry.get()).toEqual([early]);

    const listener = vi.fn();
    registry.subscribe(listener);
    const late = fakeWallet();
    target.dispatchEvent(new CustomEvent("wallet-standard:register-wallet", { detail: (api: { register: (w: StandardWallet) => void }) => api.register(late) }));
    expect(registry.get()).toEqual([early, late]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("ignores a faulty wallet callback", () => {
    const target = new EventTarget();
    const registry = createWalletRegistry(target);
    target.dispatchEvent(new CustomEvent("wallet-standard:register-wallet", { detail: () => { throw new Error("bad wallet"); } }));
    target.dispatchEvent(new CustomEvent("wallet-standard:register-wallet", { detail: "not a function" }));
    expect(registry.get()).toEqual([]);
  });
});

describe("wallet support and connection", () => {
  it("supports only Solana mainnet wallets that can connect and sign transactions", () => {
    expect(isSupportedWallet(fakeWallet())).toBe(true);
    expect(isSupportedWallet(fakeWallet({}, ["ethereum:1"]))).toBe(false);
    expect(isSupportedWallet(fakeWallet({ "solana:signTransaction": undefined }))).toBe(false);
  });

  it("connects, and distinguishes rejection, failure, no account and wrong network", async () => {
    expect(await connectWallet(fakeWallet())).toEqual({ ok: true, account: account() });
    const reject = fakeWallet({ "standard:connect": { connect: async () => Promise.reject(Object.assign(new Error("User rejected the request."), { code: 4001 })) } });
    expect(await connectWallet(reject)).toEqual({ ok: false, reason: "rejected" });
    const broken = fakeWallet({ "standard:connect": { connect: async () => Promise.reject(new Error("boom")) } });
    expect(await connectWallet(broken)).toEqual({ ok: false, reason: "failed" });
    expect(pickAccount([])).toEqual({ ok: false, reason: "no-account" });
    expect(pickAccount([account(["solana:devnet"])])).toEqual({ ok: false, reason: "wrong-network" });
  });

  it("classifies wallet errors", () => {
    expect(classifyWalletError({ code: 4001 })).toBe("rejected");
    expect(classifyWalletError(new Error("Transaction cancelled"))).toBe("rejected");
    expect(classifyWalletError({ name: "WalletSignTransactionError", message: "User denied" })).toBe("rejected");
    expect(classifyWalletError(new Error("Internal error"))).toBe("failed");
    expect(classifyWalletError(null)).toBe("failed");
  });
});

describe("signTransaction", () => {
  it("passes bytes to the wallet on Solana mainnet and returns the signed bytes", async () => {
    const w = fakeWallet();
    const tx = new Uint8Array([1, 2, 3]);
    expect(await signTransaction(w, account(), tx)).toEqual(tx);
    const f = w.features["solana:signTransaction"] as { signTransaction: ReturnType<typeof vi.fn> };
    expect(f.signTransaction).toHaveBeenCalledWith({ account: account(), transaction: tx, chain: "solana:mainnet" });
  });

  it("turns a refusal into a rejected WalletActionError, and empty output into a failure", async () => {
    const refuse = fakeWallet({ "solana:signTransaction": { supportedTransactionVersions: [0], signTransaction: async () => Promise.reject({ code: 4001 }) } });
    await expect(signTransaction(refuse, account(), new Uint8Array([1]))).rejects.toMatchObject({ kind: "rejected" });
    const empty = fakeWallet({ "solana:signTransaction": { supportedTransactionVersions: [0], signTransaction: async () => [] } });
    await expect(signTransaction(empty, account(), new Uint8Array([1]))).rejects.toBeInstanceOf(WalletActionError);
  });

  it("checks transaction version support", () => {
    expect(supportsTransactionVersion(fakeWallet(), 0)).toBe(true);
    expect(supportsTransactionVersion(fakeWallet(), 1)).toBe(false);
  });

  it("shortens addresses for display", () => {
    expect(shortAddress(ADDRESS)).toBe("7xKX…gAsU");
  });
});
