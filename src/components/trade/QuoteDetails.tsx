import type { TokenisedProduct } from "@/lib/catalogue/types";
import { formatBps, formatImpact, hasTransferFee, inputAmount, mintLabel, productAmount, ROUTER_NAMES } from "@/lib/trade/display";
import type { JupiterOrder } from "@/lib/trade/jupiter";
import type { Freshness } from "@/lib/trade/swap-input";
import type { TokenState } from "@/lib/trade/token-state";
import type { InputToken } from "@/lib/trade/tokens";

const DT = "text-xs font-semibold tracking-wide text-ink-muted uppercase";

/**
 * A live Jupiter quote, converted from raw base units: the input with the
 * input token's decimals, the output with the product's decimals and active
 * Scaled UI multiplier. Every figure comes from the actual response.
 */
export function QuoteDetails({
  order,
  product,
  input,
  tokenState,
  freshness,
}: {
  order: JupiterOrder;
  product: TokenisedProduct;
  input: InputToken;
  tokenState: TokenState | null;
  freshness: Freshness;
}) {
  const expected = productAmount(order.outAmount, tokenState);
  const minimum = productAmount(order.otherAmountThreshold, tokenState);
  const expired = freshness.state === "expired";

  return (
    <div className={expired ? "opacity-60" : ""} data-quote={expired ? "expired" : "fresh"}>
      <dl className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm sm:grid-cols-2">
        <div className="bg-ivory px-4 py-3">
          <dt className={DT}>You pay</dt>
          <dd className="mt-1 font-display text-2xl font-bold">
            {inputAmount(order.inAmount, input)} {input.symbol}
          </dd>
        </div>
        <div className="bg-ivory px-4 py-3">
          <dt className={DT}>You would receive about</dt>
          <dd className="mt-1 font-display text-2xl font-bold" data-testid="quote-out">
            {expected !== null ? `${expected} ${product.symbol}` : "Not shown"}
          </dd>
          <dd className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            {expected === null
              ? `The token’s decimals and multiplier could not be read, so ${order.outAmount} raw base units cannot be converted to ${product.symbol}.`
              : tokenState?.multiplier
                ? `Raw ${order.outAmount} base units × multiplier ${tokenState.multiplier}, ${tokenState.decimals} decimals.`
                : `Raw ${order.outAmount} base units, ${tokenState?.decimals} decimals.`}
          </dd>
          {hasTransferFee(tokenState) ? (
            <dd className="mt-1.5 rounded-lg bg-butter px-2.5 py-1.5 text-xs leading-relaxed font-semibold text-ink" data-testid="transfer-fee-note">
              This token has a transfer fee setting onchain, so a fee could apply. Gekko Studio does not check the
              current fee or include it in these figures. If a fee applies, you would receive less.
            </dd>
          ) : null}
        </div>
        <div className="bg-ivory px-4 py-3">
          <dt className={DT}>Minimum after slippage</dt>
          <dd className="mt-1 font-semibold">{minimum !== null ? `${minimum} ${product.symbol}` : "Not shown"}</dd>
          <dd className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            Slippage is how far the price may move against you before the swap cancels itself. This quote allows{" "}
            {formatBps(order.slippageBps)}; the order you would sign sets its own limit, shown on review.
          </dd>
        </div>
        <div className="bg-ivory px-4 py-3">
          <dt className={DT}>Price impact</dt>
          <dd className="mt-1 font-semibold">{order.priceImpactPct === null ? "Not reported" : formatImpact(order.priceImpactPct)}</dd>
          <dd className="mt-0.5 text-xs leading-relaxed text-ink-muted">How much this trade’s own size moves the price, as reported by Jupiter.</dd>
        </div>
        <div className="bg-ivory px-4 py-3">
          <dt className={DT}>Fees</dt>
          <dd className="mt-1 font-semibold">
            {order.feeBps === null ? "Not reported" : `${formatBps(order.feeBps)} Jupiter fee`}
            {order.feeMint ? ` in ${mintLabel(order.feeMint, product)}` : ""}
          </dd>
          <dd className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            Solana network fees are set when a transaction is built and would be shown before signing.
          </dd>
        </div>
        <div className="bg-ivory px-4 py-3">
          <dt className={DT}>Route</dt>
          <dd className="mt-1 font-semibold">{ROUTER_NAMES[order.router] ?? order.router}</dd>
          <dd className="mt-1">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs">
              {order.route.map((s, i) => (
                <li key={`${s.label}-${i}`} className="rounded-full border border-line bg-stone px-2.5 py-1">
                  {s.label}: {mintLabel(s.inputMint, product)} → {mintLabel(s.outputMint, product)}
                  {s.percent < 100 ? ` (${s.percent}%)` : ""}
                </li>
              ))}
            </ol>
          </dd>
        </div>
      </dl>
    </div>
  );
}
