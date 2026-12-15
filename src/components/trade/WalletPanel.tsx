"use client";

import { BUTTON, BUTTON_SOLID } from "@/components/studio/ui";
import { shortAddress, type StandardWallet } from "@/lib/wallet/standard";
import type { WalletState } from "@/lib/wallet/useWallet";

const ERRORS: Record<Extract<WalletState, { status: "error" }>["reason"], string> = {
  rejected: "You declined the connection request. Nothing was shared.",
  failed: "The wallet could not connect. Try again, or try another wallet.",
  "no-account": "The wallet did not share an account.",
  "wrong-network": "This wallet account is not on Solana mainnet. Switch the wallet to Solana mainnet and connect again.",
};

/**
 * Wallet connection. Connecting is only ever started by the user pressing a
 * button; browsing and quotes never need a wallet. Gekko Studio asks for an
 * address only. It never asks for a seed phrase or private key.
 */
export function WalletPanel({
  state,
  supported,
  otherCount,
  onConnect,
  onDisconnect,
  onDismiss,
  locked,
  noWalletText = "A wallet is only needed to buy, and buying isn’t available in Gekko yet.",
}: {
  state: WalletState;
  supported: readonly StandardWallet[];
  /** Wallets found that cannot be used for Solana transactions. */
  otherCount: number;
  onConnect: (wallet: StandardWallet) => void;
  onDisconnect: () => void;
  onDismiss: () => void;
  /** True while a transaction is in progress: the wallet cannot be changed. */
  locked: boolean;
  /** Sentence shown after "No Solana wallet was found in this browser." */
  noWalletText?: string;
}) {
  if (state.status === "connected") {
    return (
      <div className="flex flex-wrap items-center gap-3" data-wallet="connected">
        <span className="inline-flex items-center gap-2 rounded-full bg-ink px-3 py-1.5 text-sm font-semibold text-ivory">
          <span aria-hidden="true" className="size-2 rounded-full bg-butter" />
          {state.wallet.name} · <span className="font-mono" title={state.account.address}>{shortAddress(state.account.address)}</span>
          <span className="sr-only"> Full address {state.account.address}</span>
        </span>
        <button type="button" className={BUTTON} onClick={onDisconnect} disabled={locked}>
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div data-wallet={state.status}>
      {state.status === "error" ? (
        <p role="alert" className="mb-3 rounded-2xl bg-butter px-4 py-3 text-sm font-semibold">
          {state.walletName}: {ERRORS[state.reason]}{" "}
          <button type="button" onClick={onDismiss} className="font-semibold text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2">
            Dismiss
          </button>
        </p>
      ) : null}
      {supported.length === 0 ? (
        <p className="text-sm leading-relaxed text-ink-muted">
          No Solana wallet was found in this browser. {noWalletText}{" "}
          {otherCount > 0 ? `${otherCount} wallet${otherCount === 1 ? "" : "s"} found cannot sign Solana transactions.` : ""}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {supported.map((w) => {
            const connecting = state.status === "connecting" && state.wallet === w;
            return (
              <button
                key={w.name}
                type="button"
                className={`${BUTTON_SOLID} inline-flex items-center gap-2 text-sm`}
                onClick={() => onConnect(w)}
                disabled={state.status === "connecting"}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- wallet-provided data: URI icon */}
                {w.icon.startsWith("data:image/") ? <img src={w.icon} alt="" className="size-4 rounded" /> : null}
                {connecting ? `Waiting for ${w.name}…` : `Connect ${w.name}`}
              </button>
            );
          })}
        </div>
      )}
      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        Connecting shares your public address only. Gekko Studio never asks for a seed phrase or private key.
      </p>
    </div>
  );
}
