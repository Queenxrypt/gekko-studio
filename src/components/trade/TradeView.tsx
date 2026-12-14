"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import { CopyButton } from "@/components/asset/CopyButton";
import { KeyTerms } from "@/components/education/KeyTerms";
import { BUTTON, BUTTON_SOLID, CARD, LINK, SECTION_TITLE, Segmented } from "@/components/studio/ui";
import { apiErrorMessage } from "@/lib/api-error";
import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct, UnderlyingAsset } from "@/lib/catalogue/types";
import { readBlockedChecks, readOrder, readQuoteResponse, readWalletResponse, type WalletBalances } from "@/lib/trade/client-api";
import { formatRaw } from "@/lib/trade/decimal";
import { productAmount } from "@/lib/trade/display";
import { flowReducer, INITIAL_FLOW, isBusy } from "@/lib/trade/flow";
import { evaluateGate, orderProblems, type UserAccountState } from "@/lib/trade/gate";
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
import { TradeQuestions, type Answer } from "./TradeQuestions";
import { WalletPanel } from "./WalletPanel";
import { WhyBlocked } from "./WhyBlocked";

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
  initial: { coingecko: ProductLiveContext; tokenState: TokenState | null; tokenStateError: string | null };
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
  const gate = evaluateGate({
    product,
    coingecko: initial.coingecko,
    tokenState: latestTokenState,
    userAccount,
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
      const order = res.ok && typeof body === "object" && body !== null ? readOrder((body as { order?: unknown }).order) : null;
      if (order) dispatch({ type: "order-received", order, atMs: wallClock(), inputKey });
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
    // Re-check at the moment of approval: G1-G5 must pass now, and the order
    // itself must be well formed for exactly the current inputs.
    const checksPassed =
      amount.ok &&
      gate.checks.slice(0, 5).every((c) => c.outcome === "pass") &&
      orderProblems({ order: flow.order, requestedInputMint: input.mint, requestedAmount: amount.raw.toString(), receivedAtMs: flow.receivedAtMs }, product.mint).length === 0;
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

  // ---- Answers to the four separate questions.
  const cg = initial.coingecko;
  const listed: Answer =
    cg.state === "live" && cg.view.check.status === "matched"
      ? { tone: "yes", text: "Yes", detail: "CoinGecko lists this exact mint for this issuer’s product." }
      : cg.state === "stale" && cg.view.check.status === "matched"
        ? { tone: "pending", text: "Matched earlier", detail: "The latest CoinGecko refresh failed." }
        : cg.state === "live" || cg.state === "stale"
          ? { tone: "no", text: "Not matched", detail: "CoinGecko’s data does not match the curated mint." }
          : { tone: "pending", text: "Unknown", detail: "CoinGecko data is not available right now." };
  const route: Answer = ready
    ? quoteFreshness?.state === "expired"
      ? { tone: "pending", text: "Quote expired", detail: "Refreshing. An expired quote is never used." }
      : { tone: "yes", text: `Yes, from ${input.symbol}`, detail: "Jupiter quoted this amount just now. A route is not permission to buy." }
    : current?.status === "error"
      ? { tone: "no", text: "No route", detail: current.message }
      : current?.status === "loading"
        ? { tone: "pending", text: "Checking…", detail: "Asking Jupiter for a live quote." }
        : { tone: "pending", text: "Not checked", detail: "Enter an amount to ask Jupiter for a quote." };
  const eligible: Answer = gate.purchaseAllowed
    ? { tone: "yes", text: "Passed", detail: "All six checks passed." }
    : {
        tone: "no",
        text: `No · ${gate.blockers.length} of 6 not passed`,
        detail: `Not passed: ${gate.blockers.map((c) => c.id).join(", ")}.${gate.blockers.some((c) => c.id === "G4") ? " Includes issuer terms and your eligibility (G4)." : ""}`,
      };
  const executable: Answer = gate.purchaseAllowed
    ? owner
      ? { tone: "yes", text: "Ready for review", detail: "Get a fresh order, review it, then approve in your wallet." }
      : { tone: "pending", text: "Connect a wallet", detail: "All checks passed. A wallet is needed to continue." }
    : { tone: "no", text: "No", detail: "Purchase is blocked until all six checks pass." };

  const tokenState = latestTokenState;
  const explorerUrl = `https://explorer.solana.com/address/${product.mint}`;
  const holding = balanceData ? productAmount(balanceData.productRaw, tokenState) : null;
  const orderSeconds = flow.step === "review" ? (() => {
    const f = freshness(flow.receivedAtMs, now, ORDER_TTL_MS, flow.order.expireAt);
    return f.state === "fresh" ? Math.ceil(f.expiresInMs / 1000) : 0;
  })() : 0;

  return (
    <div className="mt-10 space-y-10">
      {/* Identity: underlying asset, product, issuer, mint. */}
      <section aria-labelledby="trade-product-heading" className={`${CARD} p-5 sm:p-7`}>
        <p className="text-xs font-bold tracking-[0.2em] text-cherry uppercase">Tokenised product</p>
        <h2 id="trade-product-heading" className="mt-1 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          {product.symbol}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Issued by <span className="font-semibold text-ink">{product.issuer}</span> · tracks {asset.name} ({asset.identity}). This token is
          not the underlying asset itself; what it entitles you to depends on the issuer’s terms.
        </p>
        <dl className="mt-5 grid gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm sm:grid-cols-2">
          <div className="bg-ivory px-4 py-3 sm:col-span-2">
            <dt className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Solana mint address</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2">
              <code className="font-mono text-[0.8rem] break-all">{product.mint}</code>
              <CopyButton value={product.mint} label={`Copy ${product.symbol} mint address`} />
              <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className={`text-xs ${LINK}`}>
                Solana Explorer<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </dd>
          </div>
          <div className="bg-ivory px-4 py-3">
            <dt className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Token program and decimals</dt>
            <dd className="mt-1 font-semibold">
              {tokenState ? `${tokenState.program === "token-2022" ? "Token-2022" : "SPL Token"} · ${tokenState.decimals} decimals` : "Not read"}
            </dd>
            {tokenStateError ? <dd className="mt-0.5 text-xs text-ink-muted">{tokenStateError}</dd> : null}
          </div>
          <div className="bg-ivory px-4 py-3">
            <dt className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Amount multiplier</dt>
            <dd className="mt-1 font-semibold">{tokenState ? (tokenState.multiplier ?? "None (no Scaled UI Amount)") : "Not read"}</dd>
            {tokenState ? (
              <dd className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                Read onchain with the Solana clock at slot {tokenState.slot.toLocaleString("en-US")}. Displayed amounts of this token are raw
                amounts times this number.
              </dd>
            ) : null}
          </div>
        </dl>
        <CoinGeckoAttribution className="mt-3" context="Product listing and identity check:" />
      </section>

      <WhyBlocked gate={gate} />

      <KeyTerms terms={["mint", "wallet", "liquidity", "swap", "slippage"]} />

      <section aria-labelledby="trade-questions-heading">
        <h2 id="trade-questions-heading" className={SECTION_TITLE}>
          Four separate questions
        </h2>
        <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-ink-muted">
          A product can be listed and have a working route, and still not be something you are permitted to buy.
        </p>
        <div className="mt-4">
          <TradeQuestions
            answers={[
              { question: "Is it listed?", answer: listed },
              { question: "Is there a route?", answer: route },
              { question: "Have the purchase checks passed?", answer: eligible },
              { question: "Can a swap be executed?", answer: executable },
            ]}
          />
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        {/* Swap form and live quote. */}
        <section aria-labelledby="trade-swap-heading" className={`${CARD} p-5 sm:p-7`}>
          <h2 id="trade-swap-heading" className={SECTION_TITLE}>
            Live quote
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
                    : "Connect a wallet to see your balance. A quote does not need one."}
                  {inputId === "sol" ? " Keep some SOL for network fees." : ""}
                </span>
              )}
            </p>
          </div>

          <div className="mt-6" aria-live="polite">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-ink-muted" data-testid="quote-status">
              <span>To receive: {product.symbol}</span>
              {current?.status === "loading" ? <span>· Getting a live quote…</span> : null}
              {ready && quoteFreshness?.state === "fresh" ? (
                <span>· Quote from {Math.max(0, Math.round((now - ready.receivedAtMs) / 1000))} s ago, refreshes automatically</span>
              ) : null}
            </p>
            {ready && quoteFreshness ? (
              <div className="mt-3">
                {quoteFreshness.state === "expired" ? (
                  <p role="status" className="mb-3 rounded-2xl bg-butter px-4 py-3 text-sm font-semibold">
                    This quote has expired and is shown for reference only. It is not current.{" "}
                    <button type="button" className={LINK} onClick={() => setRefreshNonce((n) => n + 1)}>
                      Refresh quote
                    </button>
                  </p>
                ) : null}
                <QuoteDetails order={ready.order} product={product} input={input} tokenState={tokenState} freshness={quoteFreshness} />
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  Quote from Jupiter’s Swap API. Jupiter provides routing only and does not endorse Gekko Studio or this product.
                </p>
              </div>
            ) : current?.status === "error" ? (
              <p role="status" className="mt-3 rounded-2xl bg-blush/50 px-4 py-3 text-sm">
                <span className="font-semibold">Quote unavailable.</span> {current.message}{" "}
                <button type="button" className={LINK} onClick={() => setRefreshNonce((n) => n + 1)}>
                  Try again
                </button>
              </p>
            ) : !amount.ok ? (
              <p className="mt-3 text-sm text-ink-muted">Enter a valid amount to see a live quote.</p>
            ) : null}
          </div>
        </section>

        {/* Purchase checks and the action area. */}
        <section aria-labelledby="trade-checks-heading" className="space-y-5">
          <h2 id="trade-checks-heading" className={SECTION_TITLE}>
            Purchase checks
          </h2>
          <GateChecks checks={gate.checks} />

          {gate.purchaseAllowed ? (
            flow.step === "idle" || flow.step === "ordering" ? (
              <div className="rounded-[var(--radius-card)] border-2 border-ink bg-stone p-5">
                <p className="text-sm leading-relaxed">
                  All checks passed for this amount. Next, Gekko Studio asks Jupiter for a fresh order for your wallet so you can review
                  it. Nothing is signed yet.
                </p>
                <button
                  type="button"
                  className={`${BUTTON_SOLID} mt-4 text-sm`}
                  onClick={() => void requestOrder()}
                  disabled={!owner || !amount.ok || flow.step === "ordering"}
                >
                  {flow.step === "ordering" ? "Getting a fresh order…" : owner ? "Get a fresh order to review" : "Connect a wallet first"}
                </button>
              </div>
            ) : null
          ) : (
            <div className="rounded-[var(--radius-card)] bg-cherry p-5 text-ivory sm:p-6" data-testid="purchase-blocked">
              <p className="flex items-center gap-2 font-display text-2xl font-bold">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="11" width="14" height="9" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                Purchase blocked
              </p>
              <p className="mt-2 text-sm leading-relaxed">
                {gate.blockers.length} of 6 checks have not passed: {gate.blockers.map((c) => `${c.id} ${c.name.toLowerCase()}`).join("; ")}.
                No transaction can be built or signed for this product. You can still view its details and live quotes.
              </p>
            </div>
          )}

          {flow.step === "failed" && blockedChecks ? (
            <p className="text-sm text-ink-muted">
              The server re-ran the checks and refused: {blockedChecks.filter((c) => c.outcome !== "pass").map((c) => c.id).join(", ")} did not pass.
            </p>
          ) : null}

          {owner ? (
            <OrderReview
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
            Swaps are individual and one product at a time. Gekko Studio never holds your tokens or keys, and a Solana transaction cannot
            be reversed once confirmed.
          </p>
          {flow.step !== "idle" && !busy ? (
            <button type="button" className={BUTTON} onClick={resetFlow}>
              Clear
            </button>
          ) : null}
        </section>
      </div>
    </div>
  );
}
