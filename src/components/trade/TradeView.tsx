"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef, useState } from "react";
import { CoinGeckoAttribution, OnchainAttribution } from "@/components/attribution/CoinGeckoAttribution";
import { CopyButton } from "@/components/asset/CopyButton";
import { IssuerDetails } from "@/components/asset/IssuerDetails";
import { KeyTerms } from "@/components/education/KeyTerms";
import { BUTTON, BUTTON_SOLID, CARD, LINK, SECTION_TITLE, Segmented } from "@/components/studio/ui";
import { apiErrorMessage } from "@/lib/api-error";
import { issuerFacts, mainPowers, whoCanBuy } from "@/lib/catalogue/issuer-facts";
import { isListed } from "@/lib/catalogue/status";
import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct, UnderlyingAsset } from "@/lib/catalogue/types";
import { buyStatus } from "@/lib/trade/buy-status";
import { readBlockedChecks, readIssuedOrder, readQuoteResponse, readWalletResponse, type WalletBalances } from "@/lib/trade/client-api";
import { formatRaw } from "@/lib/trade/decimal";
import { productAmount } from "@/lib/trade/display";
import { flowReducer, INITIAL_FLOW, isBusy } from "@/lib/trade/flow";
import { evaluateGate, type UserAccountState } from "@/lib/trade/gate";
import type { SolanaMarketContext } from "@/lib/trade/solana-market";
import type { JupiterOrder } from "@/lib/trade/jupiter";
import { runApprovedSwap, type SignOutcome } from "@/lib/trade/run";
import { describeAmountError, freshness, ORDER_TTL_MS, QUOTE_REFRESH_MS, QUOTE_TTL_MS, validateSwapAmount } from "@/lib/trade/swap-input";
import type { TokenState } from "@/lib/trade/token-state";
import { INPUT_TOKENS, type InputTokenId } from "@/lib/trade/tokens";
import { signTransaction, supportsTransactionVersion, WalletActionError } from "@/lib/wallet/standard";
import { useWallet } from "@/lib/wallet/useWallet";
import { GateChecks } from "./GateChecks";
import { OrderReview } from "./OrderReview";
import { QuoteDetails } from "./QuoteDetails";
import { WalletPanel } from "./WalletPanel";

type QuoteState =
  | { status: "idle" }
  | { status: "loading"; key: string }
  | { status: "ready"; key: string; order: JupiterOrder; receivedAtMs: number }
  | { status: "error"; key: string; message: string };

type BalanceState =
  | { owner: string; status: "ready"; data: WalletBalances }
  | { owner: string; status: "error"; message: string };

/** Wall-clock time for event handlers (kept outside render). */
const wallClock = (): number => Date.now();

function useNow(intervalMs = 1_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

const INPUT_OPTIONS = [
  { id: "usdc" as const, label: "USDC" },
  { id: "sol" as const, label: "SOL" },
];

export function TradeView({
  product,
  asset,
  initial,
}: {
  product: TokenisedProduct;
  asset: UnderlyingAsset;
  initial: { coingecko: ProductLiveContext; solanaMarket: SolanaMarketContext; tokenState: TokenState | null; tokenStateError: string | null };
}) {
  const now = useNow();
  const { wallets, supported, state: wallet, connect, disconnect, reset: resetWallet } = useWallet();
  const [inputId, setInputId] = useState<InputTokenId>("usdc");
  const [amountText, setAmountText] = useState("");
  const [quote, setQuote] = useState<QuoteState>({ status: "idle" });
  const [latestTokenState, setLatestTokenState] = useState<TokenState | null>(initial.tokenState);
  const [tokenStateError, setTokenStateError] = useState<string | null>(initial.tokenStateError);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [balances, setBalances] = useState<BalanceState | null>(null);
  const [balanceNonce, setBalanceNonce] = useState(0);
  const [flow, dispatch] = useReducer(flowReducer, INITIAL_FLOW);
  const [blockedChecks, setBlockedChecks] = useState<ReturnType<typeof readBlockedChecks>>(null);
  const inFlight = useRef(false);

  const input = INPUT_TOKENS[inputId];
  const owner = wallet.status === "connected" ? wallet.account.address : null;
  const balanceData = balances && balances.owner === owner && balances.status === "ready" ? balances.data : null;
  const balanceRaw = balanceData ? BigInt(inputId === "sol" ? balanceData.solLamports : balanceData.usdcRaw) : null;
  const amount = validateSwapAmount(amountText, input, balanceRaw);
  const quoteKey = amount.ok ? `${product.id}|${inputId}|${amount.raw.toString()}` : null;

  // ---- Wallet balances (read-only), refreshed after a confirmed swap.
  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    fetch("/api/trade/wallet", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ owner, productId: product.id }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const body: unknown = await res.json().catch(() => null);
        const data = res.ok ? readWalletResponse(body) : null;
        setBalances(
          data
            ? { owner, status: "ready", data }
            : { owner, status: "error", message: apiErrorMessage(res.status, body, "Your balances could not be read.") },
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setBalances({ owner, status: "error", message: "Your balances could not be read." });
      });
    return () => controller.abort();
  }, [owner, product.id, balanceNonce]);

  // ---- Live quote: debounced on change, refreshed while the page is visible.
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    if (!quoteKey) return;
    const [, inputParam, amountParam] = quoteKey.split("|");
    const changed = lastKey.current !== quoteKey;
    lastKey.current = quoteKey;
    const controller = new AbortController();
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const startTimer = setTimeout(async () => {
      if (!changed && document.visibilityState === "hidden") return;
      setQuote({ status: "loading", key: quoteKey });
      try {
        const params = new URLSearchParams({ product: product.id, input: inputParam, amount: amountParam });
        const res = await fetch(`/api/trade/quote?${params}`, { signal: controller.signal });
        const body: unknown = await res.json().catch(() => null);
        if (controller.signal.aborted) return;
        const parsed = res.ok ? readQuoteResponse(body) : null;
        if (parsed) {
          setQuote({ status: "ready", key: quoteKey, order: parsed.order, receivedAtMs: Date.now() });
          setLatestTokenState(parsed.tokenState);
          setTokenStateError(parsed.tokenStateError);
        } else {
          setQuote({ status: "error", key: quoteKey, message: apiErrorMessage(res.status, body, "The quote could not be read.") });
        }
      } catch {
        if (controller.signal.aborted) return;
        setQuote({ status: "error", key: quoteKey, message: "Gekko Studio could not reach its quote service." });
      }
      refreshTimer = setTimeout(() => setRefreshNonce((n) => n + 1), QUOTE_REFRESH_MS);
    }, changed ? 600 : 0);
    return () => {
      controller.abort();
      clearTimeout(startTimer);
      clearTimeout(refreshTimer);
    };
  }, [quoteKey, refreshNonce, product.id]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setRefreshNonce((n) => n + 1);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const current = quote.status !== "idle" && quote.key === quoteKey ? quote : null;
  const ready = current?.status === "ready" ? current : null;
  const quoteFreshness = ready ? freshness(ready.receivedAtMs, now, QUOTE_TTL_MS, ready.order.expireAt) : null;

  const userAccount: UserAccountState = owner
    ? balanceData
      ? balanceData.productAccount
      : { state: "unavailable" }
    : { state: "no-wallet" };
  const gateInputs = {
    product,
    coingecko: initial.coingecko,
    solanaMarket: initial.solanaMarket,
    tokenState: latestTokenState,
    userAccount,
    wallet: owner,
    // No eligibility provider exists yet, so this is never anything else.
    eligibility: { state: "not-configured" as const },
  };
  const gate = evaluateGate({
    ...gateInputs,
    quote: ready && amount.ok ? { order: ready.order, requestedInputMint: input.mint, requestedAmount: amount.raw.toString(), receivedAtMs: ready.receivedAtMs } : null,
    quoteError: current?.status === "error" ? current.message : null,
    nowMs: now,
  });

  const busy = isBusy(flow);
  const resetFlow = () => {
    dispatch({ type: "reset" });
    setBlockedChecks(null);
  };

  // ---- Explicit user actions only below this line.
  const requestOrder = async () => {
    if (inFlight.current || !owner || !amount.ok || !quoteKey) return;
    const inputKey = quoteKey;
    inFlight.current = true;
    setBlockedChecks(null);
    dispatch({ type: "request-order" });
    try {
      const res = await fetch("/api/trade/order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId: product.id, input: inputId, amount: amount.raw.toString(), taker: owner }),
      });
      const body: unknown = await res.json().catch(() => null);
      const issued = res.ok ? readIssuedOrder(body) : null;
      if (issued) dispatch({ type: "order-received", ...issued, atMs: wallClock(), inputKey });
      else {
        setBlockedChecks(readBlockedChecks(body));
        dispatch({ type: "order-failed", message: apiErrorMessage(res.status, body, "A fresh order could not be obtained.") });
      }
    } catch {
      dispatch({ type: "order-failed", message: "Gekko Studio could not reach its order service." });
    } finally {
      inFlight.current = false;
    }
  };

  const approve = async () => {
    if (inFlight.current || flow.step !== "review" || wallet.status !== "connected") return;
    // Re-check at the moment of approval: all six checks, on the exact order being approved.
    const checksPassed =
      amount.ok &&
      evaluateGate({
        ...gateInputs,
        quote: { order: flow.order, requestedInputMint: input.mint, requestedAmount: amount.raw.toString(), receivedAtMs: flow.receivedAtMs },
        quoteError: null,
        nowMs: wallClock(),
      }).purchaseAllowed;
    const action = { type: "approve" as const, nowMs: wallClock(), inputKey: quoteKey, checksPassed };
    const next = flowReducer(flow, action);
    dispatch(action);
    if (next.step !== "signing") return;
    inFlight.current = true;
    const { wallet: w, account } = wallet;
    const order = next.order;
    try {
      await runApprovedSwap({
        productId: product.id,
        order,
        expected: { inputMint: input.mint, outputMint: product.mint, inAmount: amount.ok ? amount.raw.toString() : "" },
        async sign(tx): Promise<SignOutcome> {
          if (!supportsTransactionVersion(w, order.transactionVersion)) {
            return { ok: false, kind: "failed", message: "This wallet cannot sign this transaction version." };
          }
          try {
            return { ok: true, signed: await signTransaction(w, account, tx) };
          } catch (error) {
            const kind = error instanceof WalletActionError ? error.kind : "failed";
            return { ok: false, kind, message: error instanceof Error ? error.message : "Signing failed." };
          }
        },
        async execute(body) {
          const res = await fetch("/api/trade/execute", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
          return { status: res.status, body: await res.json().catch(() => null) };
        },
        async status(signature) {
          const res = await fetch(`/api/trade/signature?${new URLSearchParams({ signature })}`);
          return { status: res.status, body: await res.json().catch(() => null) };
        },
        dispatch,
        sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      });
    } finally {
      inFlight.current = false;
      setBalanceNonce((n) => n + 1);
    }
  };

  const status = buyStatus(gate);
  const facts = issuerFacts(product);
  const who = whoCanBuy(facts);
  const controls = mainPowers(facts);
  const tokenState = latestTokenState;
  const explorerUrl = `https://explorer.solana.com/address/${product.mint}`;
  const holding = balanceData ? productAmount(balanceData.productRaw, tokenState) : null;
  const orderSeconds = flow.step === "review" ? (() => {
    const f = freshness(flow.receivedAtMs, now, ORDER_TTL_MS, flow.order.expireAt);
    return f.state === "fresh" ? Math.ceil(f.expiresInMs / 1000) : 0;
  })() : 0;

  return (
    <div className="mt-10 space-y-10">
      <section aria-labelledby="trade-product-heading" className={`${CARD} p-5 sm:p-7`}>
        <h2 id="trade-product-heading" className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          {product.symbol}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          by <span className="font-semibold text-ink">{product.issuer}</span> · tracks {asset.name} · on Solana
        </p>
        <p className="mt-4 max-w-[70ch] leading-relaxed">{facts.whatYouHold}</p>
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm leading-relaxed md:grid-cols-2">
          <div>
            <dt className="font-semibold">Who can buy</dt>
            <dd>
              {who.summary}
              {who.professionals ? ` ${who.professionals}` : ""}
              {who.source ? (
                <>
                  {" "}
                  Source:{" "}
                  <a href={who.source.url} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {who.source.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </>
              ) : null}
            </dd>
          </div>
          {controls ? (
            <div>
              <dt className="font-semibold">Issuer controls</dt>
              <dd>{controls}</dd>
            </div>
          ) : null}
        </dl>
        {isListed(product) ? (
          <p className="mt-4 text-sm">
            <Link href={`/discover/${asset.id}`} className={LINK}>
              Restrictions, risks and redeeming
            </Link>
          </p>
        ) : (
          // Discover doesn't show this product, so its details are here.
          <details className="mt-4 border-t border-line pt-4 text-sm leading-relaxed">
            <summary className="cursor-pointer font-semibold hover:text-cherry">Restrictions, risks and redeeming</summary>
            <IssuerDetails facts={facts} className="mt-3" />
          </details>
        )}
        <details className="mt-4 border-t border-line pt-4 text-sm">
          <summary className="cursor-pointer font-semibold hover:text-cherry">Token details</summary>
          <dl className="mt-3 space-y-3">
            <div>
              <dt className="text-xs font-semibold text-ink-muted">Solana token address (mint)</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <code className="font-mono text-[0.8rem] break-all">{product.mint}</code>
                <CopyButton value={product.mint} label={`Copy ${product.symbol} token address`} />
                <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                  Solana Explorer<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink-muted">Onchain settings</dt>
              <dd className="mt-1">
                {tokenState
                  ? `${tokenState.program === "token-2022" ? "Token-2022" : "SPL Token"}, ${tokenState.decimals} decimals${tokenState.multiplier ? `, amounts multiplied by ${tokenState.multiplier}` : ""}. Read at slot ${tokenState.slot.toLocaleString("en-US")}.`
                  : (tokenStateError ?? "Not read yet.")}
              </dd>
            </div>
          </dl>
        </details>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        {/* Swap form and live quote. */}
        <section aria-labelledby="trade-swap-heading" className={`${CARD} p-5 sm:p-7`}>
          <h2 id="trade-swap-heading" className={SECTION_TITLE}>
            See a live price
          </h2>
          <div className="mt-4 rounded-2xl border border-line bg-ivory px-4 py-4">
            <p className="mb-2 text-xs font-semibold tracking-wide text-ink-muted uppercase">Wallet</p>
            <WalletPanel
              state={wallet}
              supported={supported}
              otherCount={wallets.length - supported.length}
              onConnect={(w) => {
                resetFlow();
                void connect(w);
              }}
              onDisconnect={() => {
                resetFlow();
                void disconnect();
              }}
              onDismiss={resetWallet}
              locked={busy}
            />
            {owner ? (
              <p className="mt-3 text-sm" data-testid="balances">
                {balances?.owner === owner && balances.status === "error" ? (
                  <span className="font-semibold">{balances.message}</span>
                ) : balanceData ? (
                  <>
                    Balances: {formatRaw(BigInt(balanceData.solLamports), 9)} SOL · {formatRaw(BigInt(balanceData.usdcRaw), 6)} USDC ·{" "}
                    {holding ?? "unknown"} {product.symbol}
                  </>
                ) : (
                  "Reading balances…"
                )}
              </p>
            ) : null}
          </div>

          <div className="mt-5">
            <p id="trade-input-label" className="text-sm font-semibold">
              Pay with
            </p>
            <div className="mt-2">
              <Segmented
                label="Pay with"
                options={INPUT_OPTIONS}
                value={inputId}
                onChange={(id) => {
                  if (busy) return;
                  resetFlow();
                  setInputId(id);
                }}
              />
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="trade-amount" className="text-sm font-semibold">
              Amount of {input.symbol}
            </label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="trade-amount"
                inputMode="decimal"
                autoComplete="off"
                value={amountText}
                disabled={busy}
                onChange={(e) => {
                  resetFlow();
                  setAmountText(e.target.value);
                }}
                aria-invalid={amountText !== "" && !amount.ok}
                aria-describedby="trade-amount-help"
                placeholder="0.00"
                className="w-full max-w-xs rounded-2xl border-2 border-ink/25 bg-ivory px-4 py-2.5 font-display text-2xl font-bold focus:border-ink focus:outline-none"
              />
              <span className="font-semibold">{input.symbol}</span>
            </div>
            <p id="trade-amount-help" className="mt-2 text-sm" role={amountText !== "" && !amount.ok ? "alert" : undefined}>
              {amountText !== "" && !amount.ok ? (
                <span className="font-semibold text-cherry">{describeAmountError(amount.error, input)}</span>
              ) : (
                <span className="text-ink-muted">
                  {balanceRaw !== null
                    ? `Available: ${formatRaw(balanceRaw, input.decimals)} ${input.symbol}.`
                    : "Connect a wallet to see your balance. You don’t need one to see a price."}
                  {inputId === "sol" ? " Keep some SOL for network fees." : ""}
                </span>
              )}
            </p>
          </div>

          <div className="mt-6" aria-live="polite">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-ink-muted" data-testid="quote-status">
              <span>To receive: {product.symbol}</span>
              {current?.status === "loading" ? <span>· Getting a live price…</span> : null}
              {ready && quoteFreshness?.state === "fresh" ? (
                <span>· Updated {Math.max(0, Math.round((now - ready.receivedAtMs) / 1000))} s ago</span>
              ) : null}
            </p>
            {ready && quoteFreshness ? (
              <div className="mt-3">
                {quoteFreshness.state === "expired" ? (
                  <p role="status" className="mb-3 rounded-2xl bg-butter px-4 py-3 text-sm font-semibold">
                    This price has expired.{" "}
                    <button type="button" className={LINK} onClick={() => setRefreshNonce((n) => n + 1)}>
                      Get a new one
                    </button>
                  </p>
                ) : null}
                <QuoteDetails order={ready.order} product={product} input={input} tokenState={tokenState} freshness={quoteFreshness} />
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  Price from Jupiter. Seeing a price doesn’t mean you’re allowed to buy.
                </p>
              </div>
            ) : current?.status === "error" ? (
              <p role="status" className="mt-3 rounded-2xl bg-blush/50 px-4 py-3 text-sm">
                <span className="font-semibold">No price available.</span> {current.message}{" "}
                <button type="button" className={LINK} onClick={() => setRefreshNonce((n) => n + 1)}>
                  Try again
                </button>
              </p>
            ) : !amount.ok ? (
              <p className="mt-3 text-sm text-ink-muted">Enter an amount to see a live price.</p>
            ) : null}
          </div>
        </section>

        {/* One clear answer about buying, then the order itself. */}
        <section aria-labelledby="trade-buy-heading" className="space-y-5">
          <div
            className={`rounded-[var(--radius-card)] p-5 sm:p-7 ${status.kind === "ready" ? "border-2 border-ink bg-stone" : "bg-butter"}`}
            data-testid="buy-status"
            data-kind={status.kind}
          >
            <h2 id="trade-buy-heading" className="font-display text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
              {status.title}
            </h2>
            {status.detail ? <p className="mt-2 text-sm leading-relaxed">{status.detail}</p> : null}
            {gate.purchaseAllowed && (flow.step === "idle" || flow.step === "ordering") ? (
              <button
                type="button"
                className={`${BUTTON_SOLID} mt-4 text-sm`}
                onClick={() => void requestOrder()}
                disabled={!owner || !amount.ok || flow.step === "ordering"}
              >
                {flow.step === "ordering" ? "Getting your order…" : "Review order"}
              </button>
            ) : null}
            <details className="mt-5 border-t border-ink/15 pt-4 text-sm">
              <summary className="cursor-pointer font-semibold hover:text-cherry">What we check before a purchase</summary>
              <div className="mt-3">
                <GateChecks checks={gate.checks} />
                <CoinGeckoAttribution className="mt-2" />
                {initial.solanaMarket.state === "live" ? <OnchainAttribution className="mt-2" context="Solana pool figures:" /> : null}
              </div>
            </details>
          </div>

          {flow.step === "failed" && blockedChecks ? (
            <p className="text-sm text-ink-muted">
              {blockedChecks.find((c) => c.outcome !== "pass")?.summary}
            </p>
          ) : null}

          {owner ? (
            <OrderReview
              key={flow.step === "review" ? flow.order.requestId : "status"}
              flow={flow}
              product={product}
              input={input}
              tokenState={tokenState}
              walletAddress={owner}
              expiresInSeconds={orderSeconds}
              onApprove={() => void approve()}
              onCancel={resetFlow}
              onStartOver={resetFlow}
            />
          ) : null}

          <p className="text-xs leading-relaxed text-ink-muted">
            Gekko Studio never holds your tokens or keys. Solana transactions can’t be reversed once confirmed.
          </p>
          {flow.step !== "idle" && !busy ? (
            <button type="button" className={BUTTON} onClick={resetFlow}>
              Clear
            </button>
          ) : null}
        </section>
      </div>
      <KeyTerms terms={["wallet", "swap", "slippage", "liquidity", "mint"]} />
    </div>
  );
}
