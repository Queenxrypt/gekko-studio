import Link from "next/link";
import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import { getProductStatuses } from "@/lib/catalogue/discover";
import { describeFailure, type MarketView, type ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { formatSignedPercent, formatUsd, formatUsdCompact, formatUtc } from "@/lib/format";
import { CopyButton } from "./CopyButton";
import { SelectionActions } from "./SelectionActions";
import { StatusList } from "./StatusList";

const DT = "text-xs font-semibold tracking-wide text-ink-muted uppercase";
const NOTE = "mt-0.5 text-sm leading-relaxed text-ink-muted";
const CELL = "bg-ivory px-4 py-4";

/**
 * One tokenised product on Solana: curated identity (issuer, mint), the live
 * CoinGecko cross-check and market data when available, and availability
 * states. Market data is this token's price, never the underlying asset's.
 */
export function ProductCard({
  product,
  assetName,
  live,
}: {
  product: TokenisedProduct;
  /** Underlying asset name, used to say this is not its price. */
  assetName: string;
  live: ProductLiveContext;
}) {
  const label = `${product.issuer} ${product.symbol}`;
  const explorerUrl = `https://explorer.solana.com/address/${product.mint}`;
  const liveView = live.state === "live" || live.state === "stale" ? live.view : null;
  const check = liveView?.check;
  const market = liveView?.market ?? null;

  return (
    <article className="rounded-[var(--radius-card)] border border-line bg-stone p-5 sm:p-7">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-cherry uppercase">
            Tokenised product
          </p>
          <h3 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            {product.symbol}
          </h3>
          <p className="text-sm text-ink-muted">
            Issuer: <span className="font-semibold text-ink">{product.issuer}</span>
          </p>
        </div>
        <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-ivory">
          Network: Solana
        </span>
      </header>

      <dl className="mt-5 grid gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm">
        <div className={CELL}>
          <dt className={DT}>Solana mint address</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2">
            <code className="font-mono text-[0.8rem] break-all">{product.mint}</code>
            <CopyButton value={product.mint} label={`Copy ${label} mint address`} />
            <a
              href={explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-cherry underline underline-offset-2"
            >
              Solana Explorer<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </dd>
          <dd className={NOTE}>From the curated research mapping.</dd>
        </div>

        {check?.status === "matched" ? (
          <div className={CELL}>
            <dt className={DT}>CoinGecko identity</dt>
            <dd className="mt-1">
              <span className="font-semibold">{check.tokenName}</span>
              <span className="text-ink-muted"> · issuer {check.issuerName}</span>
            </dd>
            <dd className={NOTE}>
              Token ID <code className="font-mono text-[0.8rem] text-ink">{check.tokenId}</code>
              {" · "}issuer ID <code className="font-mono text-[0.8rem] text-ink">{check.issuerId}</code>
            </dd>
          </div>
        ) : null}

        <div className="grid gap-px bg-line sm:grid-cols-2">
          <MarketCells live={live} market={market} marketNote={liveView?.marketNote ?? null} assetName={assetName} />
          <div className={CELL}>
            <dt className={DT}>Issuer terms, rights and restrictions</dt>
            <dd className="mt-1 font-semibold">Not verified</dd>
            <dd className={NOTE}>
              Check the issuer’s official documents. Nothing is inferred from
              the product name or from market data.
            </dd>
          </div>
        </div>
      </dl>

      {market && check?.status === "matched" ? (
        <MarketFootnote live={live} market={market} networkCount={check.networkCount} />
      ) : null}

      <h4 className="mt-8 font-display text-lg font-bold">Availability</h4>
      <div className="mt-3">
        <StatusList statuses={getProductStatuses(product, live)} />
      </div>

      <footer className="mt-7 flex flex-col gap-4 border-t border-line pt-6">
        <SelectionActions productId={product.id} productLabel={label} assetName={assetName} />
        <p className="text-sm font-semibold text-ink-muted">
          Purchase blocked: required checks have not run.{" "}
          <Link href={`/trade?product=${product.id}`} className="text-cherry underline underline-offset-2">
            See the purchase checks and a live quote in Trade
          </Link>
        </p>
      </footer>
    </article>
  );
}

function orNotProvided(value: number | null, format: (n: number) => string) {
  return value === null ? "Not provided by CoinGecko" : format(value);
}

function MarketCells({
  live,
  market,
  marketNote,
  assetName,
}: {
  live: ProductLiveContext;
  market: MarketView | null;
  marketNote: string | null;
  assetName: string;
}) {
  if (!market) {
    let note: string;
    switch (live.state) {
      case "loading":
        note = "Loading live CoinGecko data…";
        break;
      case "not-integrated":
        note = "Live CoinGecko data is not enabled for this product.";
        break;
      case "unavailable":
        note = `Live data unavailable. ${describeFailure(live.reason)}`;
        break;
      default:
        note =
          live.view.check.status === "matched"
            ? (marketNote ?? "Live market data could not be loaded.")
            : "Hidden: this product did not match CoinGecko’s data.";
    }
    return (
      <div className={CELL}>
        <dt className={DT}>Product market price</dt>
        <dd className="mt-1 font-semibold">Not available</dd>
        <dd className={NOTE}>{note}</dd>
      </div>
    );
  }

  return (
    <>
      <div className={CELL}>
        <dt className={DT}>Product market price</dt>
        <dd className="mt-1 font-display text-2xl font-bold">
          {orNotProvided(market.currentPrice, formatUsd)}
        </dd>
        <dd className={NOTE}>
          {market.priceChangePercentage24h === null
            ? "24h change not provided"
            : `${formatSignedPercent(market.priceChangePercentage24h)} in 24h`}
          . This token’s price, not {assetName}’s own price.
        </dd>
      </div>
      <div className={CELL}>
        <dt className={DT}>Market cap</dt>
        <dd className="mt-1 font-semibold">{orNotProvided(market.marketCap, formatUsdCompact)}</dd>
        <dd className={NOTE}>All networks CoinGecko tracks</dd>
      </div>
      <div className={CELL}>
        <dt className={DT}>24h trading volume</dt>
        <dd className="mt-1 font-semibold">{orNotProvided(market.totalVolume, formatUsdCompact)}</dd>
        <dd className={NOTE}>All networks CoinGecko tracks</dd>
      </div>
    </>
  );
}

function MarketFootnote({
  live,
  market,
  networkCount,
}: {
  live: ProductLiveContext;
  market: MarketView;
  networkCount: number;
}) {
  const scope =
    networkCount > 1
      ? `CoinGecko tracks this token on ${networkCount} networks; market cap and volume are not Solana-only.`
      : "CoinGecko tracks this token on Solana only.";
  return (
    <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-ink-muted">
      {live.state === "stale" ? (
        <p className="rounded-xl bg-butter px-3 py-2 font-semibold text-ink">
          Stale: shown from {formatUtc(live.fetchedAt)}. The latest refresh failed.{" "}
          {describeFailure(live.reason)}
        </p>
      ) : null}
      {market.providerStale ? (
        <p className="rounded-xl bg-butter px-3 py-2 font-semibold text-ink">
          Stale: CoinGecko last updated this price at{" "}
          {market.lastUpdated ? formatUtc(market.lastUpdated) : "an unknown time"}.
        </p>
      ) : null}
      <p>
        USD. {scope}
        {market.lastUpdated ? ` CoinGecko last updated ${formatUtc(market.lastUpdated)}.` : ""}
      </p>
      <CoinGeckoAttribution />
    </div>
  );
}
