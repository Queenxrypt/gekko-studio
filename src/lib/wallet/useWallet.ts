"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  connectWallet,
  disconnectWallet,
  getBrowserWalletRegistry,
  isSupportedWallet,
  onWalletChange,
  pickAccount,
  type StandardWallet,
  type WalletAccount,
} from "./standard";

/**
 * Wallet connection state for Trade. Nothing connects automatically: the
 * user chooses a wallet and presses Connect.
 */

export type WalletState =
  | { status: "disconnected" }
  | { status: "connecting"; wallet: StandardWallet }
  | { status: "connected"; wallet: StandardWallet; account: WalletAccount }
  | { status: "error"; reason: "rejected" | "failed" | "no-account" | "wrong-network"; walletName: string };

const EMPTY: readonly StandardWallet[] = [];
const noop = () => () => {};

export function useWallets(): readonly StandardWallet[] {
  const registry = getBrowserWalletRegistry();
  return useSyncExternalStore(
    registry ? registry.subscribe : noop,
    registry ? registry.get : () => EMPTY,
    () => EMPTY,
  );
}

export function useWallet() {
  const wallets = useWallets();
  const supported = wallets.filter(isSupportedWallet);
  const [state, setState] = useState<WalletState>({ status: "disconnected" });

  const connect = useCallback(async (wallet: StandardWallet) => {
    setState({ status: "connecting", wallet });
    const result = await connectWallet(wallet);
    setState(result.ok ? { status: "connected", wallet, account: result.account } : { status: "error", reason: result.reason, walletName: wallet.name });
  }, []);

  const disconnect = useCallback(async () => {
    if (state.status === "connected") await disconnectWallet(state.wallet);
    setState({ status: "disconnected" });
  }, [state]);

  const connectedWallet = state.status === "connected" ? state.wallet : null;
  useEffect(() => {
    if (!connectedWallet) return;
    // The wallet may switch account or disconnect on its own side.
    return onWalletChange(connectedWallet, (accounts) => {
      if (accounts === undefined) return;
      const picked = pickAccount(accounts);
      setState(
        picked.ok
          ? { status: "connected", wallet: connectedWallet, account: picked.account }
          : picked.reason === "no-account"
            ? { status: "disconnected" }
            : { status: "error", reason: picked.reason, walletName: connectedWallet.name },
      );
    });
  }, [connectedWallet]);

  return { wallets, supported, state, connect, disconnect, reset: () => setState({ status: "disconnected" }) };
}
