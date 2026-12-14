"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import { CARD, LINK, Note, SECTION_TITLE, BUTTON } from "@/components/studio/ui";
import { WalletPanel } from "@/components/trade/WalletPanel";
import { formatUtc } from "@/lib/format";
import { apiErrorMessage } from "@/lib/api-error";
import { readPortfolioResponse } from "@/lib/portfolio/client-api";
import type { Portfolio } from "@/lib/portfolio/model";
import { formatCents } from "@/lib/studio/units";
import { useWallet } from "@/lib/wallet/useWallet";
import { AllocationPanel } from "./AllocationPanel";
import { HoldingsList } from "./HoldingsList";

type ReadState =
  | { owner: string; nonce: number; status: "ready"; portfolio: Portfolio }
  | { owner: string; nonce: number; status: "error"; message: string };

const FALLBACK = "Your wallet could not be read. Nothing is shown rather than a guess.";

/**
 * Portfolio: a read-only view of the connected wallet. It asks the wallet for
 * a public address only and never requests a signature or a transaction.
 * Balances come from the Solana network; prices from CoinGecko.
 */
export function PortfolioView() {
  const { wallets, supported, state: wallet, connect, disconnect, reset } = useWallet();
  const [nonce, setNonce] = useState(0);
  const [read, setRead] = useState<ReadState | null>(null);
  const owner = wallet.status === "connected" ? wallet.account.address : null;

  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    fetch("/api/portfolio", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ owner }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const body: unknown = await res.json().catch(() => null);
        const portfolio = res.ok ? readPortfolioResponse(body) : null;
        setRead(
          portfolio && portfolio.owner === owner
            ? { owner, nonce, status: "ready", portfolio }
            : { owner, nonce, status: "error", message: apiErrorMessage(res.status, body, FALLBACK) },
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setRead({ owner, nonce, status: "error", message: FALLBACK });
      });
    return () => controller.abort();
  }, [owner, nonce]);

  const current = read && read.owner === owner ? read : null;
  const loading = owner !== null && (current === null || current.nonce !== nonce);

  return (
    <div className="mt-10 grid gap-10">
      <section aria-labelledby="portfolio-wallet-heading" className={`${CARD} p-5 sm:p-7`}>
        <h2 id="portfolio-wallet-heading" className={SECTION_TITLE}>
          Wallet
        </h2>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink-muted">
          Portfolio only reads. It shows what this Solana address holds right now. It never asks you to sign, send or
          approve anything.
        </p>
        <div className="mt-4">
          <WalletPanel
            state={wallet}
            supported={supported}
            otherCount={wallets.length - supported.length}
            onConnect={(w) => void connect(w)}
            onDisconnect={() => {
              setRead(null);
              void disconnect();
            }}
            onDismiss={reset}
            locked={false}
            noWalletText="Install or unlock a Solana wallet to see what your address holds. Discover, Compare and Studio work without one."
          />
        </div>
        {owner ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <button type="button" className={BUTTON} onClick={() => setNonce((n) => n + 1)} disabled={loading}>
              {loading ? "Reading…" : "Refresh"}
            </button>
            {current?.status === "ready" ? (
              <span className="text-ink-muted" data-testid="read-time">
                Read {formatUtc(current.portfolio.readAt)}
                {current.portfolio.slot !== null ? ` · Solana slot ${current.portfolio.slot.toLocaleString("en-US")}` : ""}
              </span>
            ) : null}
          </div>
        ) : null}
      </section>

      {!owner ? (
        <Disconnected />
      ) : loading ? (
        <p role="status" className="text-sm font-semibold text-ink-muted" data-testid="portfolio-loading">
          Reading your wallet from the Solana network and prices from CoinGecko…
        </p>
      ) : current?.status === "error" ? (
        <div role="alert" data-testid="portfolio-error">
          <Note>
            <span className="font-semibold">{current.message}</span> No balances are shown, because an unread balance is
            not the same as a zero balance.
          </Note>
        </div>
      ) : current?.status === "ready" ? (
        <PortfolioResult portfolio={current.portfolio} />
      ) : null}
    </div>
  );
}

function Disconnected() {
  return (
    <section aria-label="Not connected" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" data-testid="portfolio-disconnected">
      <p className="font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
        Connect a wallet to see what it actually holds.
      </p>
      <div className="grid gap-3 text-sm leading-relaxed">
        <p>
          You will see SOL, USDC and any tokenised products in the Gekko Studio catalogue, identified by exact mint matches, with
          live CoinGecko token prices where they are available. Other tokens are listed by mint address only.
        </p>
        <p className="text-ink-muted">
          Portfolio shows current holdings only. It does not track what you paid, profit or loss, returns or past
          transactions, and nothing here is a recommendation. Your{" "}
          <Link href="/studio" className={LINK}>
            Studio plan
          </Link>{" "}
          is kept separately in this browser.
        </p>
      </div>
    </section>
  );
}

function PortfolioResult({ portfolio }: { portfolio: Portfolio }) {
  const { totals, reads } = portfolio;
  const failedReads = [
    !reads.sol.ok ? `SOL balance: ${reads.sol.message}` : null,
    !reads.token.ok ? `Token program accounts: ${reads.token.message}` : null,
    !reads.token2022.ok ? `Token-2022 accounts: ${reads.token2022.message}` : null,
    !reads.mints.ok ? `Token mint details: ${reads.mints.message}` : null,
  ].filter((x): x is string => x !== null);
  const nonEmpty = portfolio.holdings.some((h) => BigInt(h.rawAmount) > BigInt(0));

  return (
    <>
      {failedReads.length > 0 ? (
        <div role="alert" data-testid="partial-read">
          <Note>
            <span className="font-semibold">Part of this wallet could not be read.</span> What is missing is not shown as
            zero.
            <span className="mt-2 block">
              {failedReads.map((r) => (
                <span key={r} className="block">
                  {r}
                </span>
              ))}
            </span>
          </Note>
        </div>
      ) : null}

      <section aria-labelledby="portfolio-value-heading" className="relative overflow-hidden rounded-[2.25rem] bg-ink px-6 py-8 text-ivory sm:px-10">
        <div aria-hidden="true" className="absolute -right-12 -bottom-16 hidden size-44 rounded-full bg-cherry sm:block" />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h2 id="portfolio-value-heading" className="text-xs font-semibold tracking-wide uppercase text-blush">
              {totals.headlineCents !== null ? "Total value" : "Total not available"}
            </h2>
            {totals.headlineCents !== null ? (
              <>
                <p className="mt-2 font-display text-5xl font-extrabold tracking-[-0.04em] sm:text-6xl" data-testid="headline-total">
                  {formatCents(BigInt(totals.headlineCents))}
                </p>
                <p className="mt-2 max-w-[46ch] text-sm text-ivory/80">
                  Every balance was read and every recognised holding has a live CoinGecko price.
                  {portfolio.holdings.some((h) => h.identity.kind === "unrecognised") ? " Unrecognised tokens are not included." : ""}
                </p>
              </>
            ) : (
              <ul className="mt-3 grid gap-1.5 text-sm" data-testid="headline-blockers">
                {totals.headlineBlockers.map((b) => (
                  <li key={b} className="flex gap-2">
                    <span aria-hidden="true" className="text-butter">
                      ×
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {totals.headlineCents === null && totals.valuedCount > 0 ? (
            <div className="rounded-3xl bg-ivory/10 p-5" data-testid="priced-subtotal">
              <p className="text-xs font-semibold tracking-wide uppercase text-blush">Priced holdings only (estimate)</p>
              <p className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {formatCents(BigInt(totals.pricedSubtotalCents))}
              </p>
              <p className="mt-2 text-sm text-ivory/80">
                {totals.valuedCount} holding{totals.valuedCount === 1 ? "" : "s"} with a price.
                {totals.subtotalIncludesStale ? " Includes stale prices, marked below with their time. Not a current value." : ""}{" "}
                Holdings without a price are left out, not counted as zero.
              </p>
            </div>
          ) : null}
        </div>
        {totals.excluded.length > 0 ? (
          <div className="relative mt-6 border-t border-ivory/20 pt-4 sm:pr-36">
            <p className="text-xs font-semibold tracking-wide uppercase text-blush">Not valued</p>
            <ul className="mt-2 grid gap-1 text-sm" data-testid="excluded">
              {totals.excluded.map((e) => (
                <li key={e.label} className="break-all">
                  <span className="font-semibold">{e.label}</span> <span className="break-normal text-ivory/80">{e.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {!nonEmpty && portfolio.balancesComplete ? (
        <p className="font-display text-2xl font-bold tracking-tight" data-testid="portfolio-empty">
          This address holds no SOL and no tokens right now.
        </p>
      ) : null}

      <HoldingsList key={portfolio.readAt} portfolio={portfolio} />
      <AllocationPanel portfolio={portfolio} />

      <div className="grid gap-2">
        <CoinGeckoAttribution context="Token prices and 24-hour token price changes:" />
        <p className="text-xs leading-relaxed text-ink-muted">
          Balances are read directly from the Solana network. Portfolio does not show what you paid, profit or loss, returns
          or transaction history, and nothing here is a recommendation. Your{" "}
          <Link href="/studio" className={LINK}>
            Studio plan
          </Link>{" "}
          is a separate plan and is not compared with these holdings.
        </p>
      </div>
    </>
  );
}
