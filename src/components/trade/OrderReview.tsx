import { useState } from "react";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { BUTTON, BUTTON_SOLID } from "@/components/studio/ui";
import { explorerTxUrl } from "@/lib/trade/bytes";
import { formatBps, formatImpact, inputAmount, lamportsToSol, networkFeeLamports, productAmount, routeSummary } from "@/lib/trade/display";
import type { FlowState } from "@/lib/trade/flow";
import type { TokenState } from "@/lib/trade/token-state";
import type { InputToken } from "@/lib/trade/tokens";

const ROW = "flex flex-col gap-0.5 border-t border-line py-2.5 sm:flex-row sm:justify-between sm:gap-6";

/**
 * Transaction review and status. The approve button exists only on the
 * review step, and it is the only way a signature is ever requested.
 */
export function OrderReview({
  flow,
  product,
  input,
  tokenState,
  walletAddress,
  expiresInSeconds,
  onApprove,
  onCancel,
  onStartOver,
}: {
  flow: FlowState;
  product: TokenisedProduct;
  input: InputToken;
  tokenState: TokenState | null;
  walletAddress: string;
  /** Seconds left on the order, or 0 when it has expired. */
  expiresInSeconds: number;
  onApprove: () => void;
  onCancel: () => void;
  onStartOver: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  if (flow.step === "idle" || flow.step === "ordering") return null;

  if (flow.step === "review") {
    const o = flow.order;
    const expected = productAmount(o.outAmount, tokenState);
    const minimum = productAmount(o.otherAmountThreshold, tokenState);
    const fees = networkFeeLamports(o);
    const canApprove = confirmed && expiresInSeconds > 0 && expected !== null && minimum !== null;
    return (
      <section aria-labelledby="trade-review-heading" className="rounded-[var(--radius-card)] border-2 border-ink bg-ivory p-5 sm:p-7" data-flow="review">
        <h3 id="trade-review-heading" className="font-display text-2xl font-bold">
          Review before signing
        </h3>
        <p className="mt-1 text-sm text-ink-muted">A fresh order from Jupiter for your wallet. Check every line.</p>
        <div className="mt-4 text-sm">
          <div className={ROW}><span className="text-ink-muted">You pay</span><span className="font-semibold">{inputAmount(o.inAmount, input)} {input.symbol}</span></div>
          <div className={ROW}><span className="text-ink-muted">You receive about</span><span className="font-semibold">{expected ?? "Unknown"} {product.symbol}</span></div>
          <div className={ROW}><span className="text-ink-muted">You receive at least</span><span className="font-semibold">{minimum ?? "Unknown"} {product.symbol} (slippage limit {formatBps(o.slippageBps)})</span></div>
          <div className={ROW}><span className="text-ink-muted">Price impact</span><span className="font-semibold">{o.priceImpactPct === null ? "Not reported" : formatImpact(o.priceImpactPct)}</span></div>
          <div className={ROW}><span className="text-ink-muted">Jupiter fee</span><span className="font-semibold">{o.feeBps === null ? "Not reported" : formatBps(o.feeBps)}</span></div>
          <div className={ROW}><span className="text-ink-muted">Solana network fees</span><span className="font-semibold">{o.gasless ? "Paid by Jupiter (gasless)" : `${lamportsToSol(fees)} SOL`}</span></div>
          <div className={ROW}><span className="text-ink-muted">Route</span><span className="font-semibold sm:text-right">{routeSummary(o, product)}</span></div>
          <div className={ROW}><span className="text-ink-muted">Product mint</span><span className="font-mono text-xs break-all">{product.mint}</span></div>
          <div className={ROW}><span className="text-ink-muted">Signing wallet</span><span className="font-mono text-xs break-all">{walletAddress}</span></div>
        </div>
        <div className="mt-4 rounded-2xl bg-butter px-4 py-3 text-sm leading-relaxed">
          <p className="font-semibold">Before you approve</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>Solana transactions can’t be reversed once confirmed.</li>
            {flow.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <label className="mt-3 flex items-start gap-2 font-semibold">
            <input type="checkbox" className="mt-1 size-4 accent-cherry" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I have read this and want this exact swap.
          </label>
        </div>
        <p className="mt-3 text-sm text-ink-muted" aria-live="polite">
          {expiresInSeconds > 0 ? `This order is valid for ${expiresInSeconds} more seconds.` : "This order has expired. Get a fresh one."}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className={`${BUTTON_SOLID} text-sm`} onClick={onApprove} disabled={!canApprove}>
            Approve and sign in wallet
          </button>
          <button type="button" className={`${BUTTON} text-sm`} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </section>
    );
  }

  const status = describeStep(flow);
  return (
    <section
      aria-labelledby="trade-status-heading"
      className={`rounded-[var(--radius-card)] p-5 sm:p-7 ${status.tone === "bad" ? "border-2 border-cherry bg-ivory" : status.tone === "good" ? "bg-ink text-ivory" : "border-2 border-ink bg-stone"}`}
      data-flow={flow.step}
    >
      <h3 id="trade-status-heading" className="font-display text-2xl font-bold" role="status" aria-live="polite">
        {status.title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed">{status.body}</p>
      {flow.step === "confirmed" && flow.totalOutputAmount ? (
        <p className="mt-2 text-sm">
          Jupiter reports {productAmount(flow.totalOutputAmount, tokenState) ?? `${flow.totalOutputAmount} raw base units`} {product.symbol} delivered.
          Your balance above is re-read from the network.
        </p>
      ) : null}
      {"signature" in flow && flow.signature ? (
        <p className="mt-3 text-sm break-all">
          Transaction signature: <span className="font-mono text-xs">{flow.signature}</span>{" "}
          <a href={explorerTxUrl(flow.signature)} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
            View in Solana Explorer<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      ) : null}
      {status.final ? (
        <button type="button" className={`${status.tone === "good" ? "rounded-full border-2 border-ivory px-3.5 py-1.5 text-xs font-semibold" : BUTTON} mt-4`} onClick={onStartOver}>
          {flow.step === "confirmed" ? "Done" : "Start over"}
        </button>
      ) : null}
    </section>
  );
}

function describeStep(flow: Exclude<FlowState, { step: "idle" | "ordering" | "review" }>): {
  title: string;
  body: string;
  tone: "neutral" | "good" | "bad";
  final: boolean;
} {
  switch (flow.step) {
    case "signing":
      return { title: "Waiting for your wallet", body: "Approve or decline the request in your wallet window. Nothing is sent until you approve there.", tone: "neutral", final: false };
    case "submitting":
      return { title: "Transaction submitted", body: "Your signed transaction was sent through Jupiter. Waiting for the Solana network. Do not close this page.", tone: "neutral", final: false };
    case "confirming":
      return { title: "Confirming", body: "Jupiter reports the swap landed. Gekko Studio is checking the Solana network independently.", tone: "neutral", final: false };
    case "confirmed":
      return { title: "Confirmed on Solana", body: "The Solana network confirmed this transaction.", tone: "good", final: true };
    case "expired":
      return { title: "Order expired", body: "The order expired before it was approved. Nothing was signed or sent.", tone: "bad", final: true };
    case "rejected":
      return { title: "You declined in your wallet", body: "Nothing was signed or sent.", tone: "bad", final: true };
    case "failed":
      return { title: "Swap failed", body: flow.message, tone: "bad", final: true };
    case "unknown":
      return {
        title: "Result not known yet",
        body: `${flow.message} Do not try again until you have checked the signature in the explorer, or you might swap twice.`,
        tone: "bad",
        final: true,
      };
  }
}
