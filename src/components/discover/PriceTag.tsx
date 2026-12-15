import { TOKENISED_PRICE_LABEL, type AssetPrice } from "@/lib/catalogue/live-types";
import { formatSignedPercent, formatUsd, formatUtc } from "@/lib/format";

/**
 * Tokenised market price and 24h change. The label always travels with the
 * number: this is the tokens' combined price, not the share's own price.
 * Direction is shown by arrow, sign and words, never by colour alone.
 */
export function PriceTag({ price, loading = false, large = false }: { price: AssetPrice | null; loading?: boolean; large?: boolean }) {
  return (
    <div>
      <p className="text-xs font-semibold text-ink-muted">{TOKENISED_PRICE_LABEL}</p>
      {price ? (
        <>
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className={`font-display font-bold tabular-nums ${large ? "text-4xl sm:text-5xl" : "text-2xl leading-tight"}`}>{formatUsd(price.priceUsd)}</span>
            {price.change24hPct !== null ? <Change pct={price.change24hPct} /> : null}
          </p>
          {price.stale ? <p className="mt-1 text-xs text-ink-muted">Older price, from {formatUtc(price.at)}</p> : null}
        </>
      ) : (
        <p className="mt-0.5 text-sm font-semibold text-ink-muted">{loading ? "Loading price…" : "No price right now"}</p>
      )}
    </div>
  );
}

/** 24h change, coloured by direction wherever it appears: green up, red down, grey unchanged. */
export function Change({ pct }: { pct: number }) {
  const rounded = Math.round(pct * 100) / 100;
  const direction = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
  return (
    <span className="text-sm font-semibold whitespace-nowrap tabular-nums" data-direction={direction}>
      <span className={TONE[direction]}>
        <span aria-hidden="true">{direction === "up" ? "▲ " : direction === "down" ? "▼ " : ""}</span>
        {formatSignedPercent(pct)}
      </span>{" "}
      <span className="font-normal text-ink-muted">24h</span>
    </span>
  );
}

const TONE = { up: "text-gain", down: "text-cherry-deep", flat: "text-ink-muted" } as const;
