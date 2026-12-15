import Link from "next/link";
import { Change } from "@/components/discover/PriceTag";
import { FACTS_READ_ON, issuerFacts, mainPowers, whoCanBuy } from "@/lib/catalogue/issuer-facts";
import type { ProductLiveContext } from "@/lib/catalogue/live-types";
import type { TokenisedProduct } from "@/lib/catalogue/types";
import { formatUsd, formatUsdCompact, formatUtc } from "@/lib/format";
import { CopyButton } from "./CopyButton";
import { IssuerDetails } from "./IssuerDetails";
import { SelectionActions } from "./SelectionActions";

const LINK = "font-semibold text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2";
const SUMMARY = "cursor-pointer py-3 font-semibold hover:text-brand-hover";

/**
 * One tokenised product. The things that could matter most to a buyer (who
 * may buy, what the issuer can do) are always visible. Everything else is one
 * tap away, with the token address and sources in their own section. Whether
 * a purchase is possible is answered above the cards and in Trade, not here.
 */
export function ProductCard({ product, assetName, live }: { product: TokenisedProduct; assetName: string; live: ProductLiveContext }) {
  const label = `${product.issuer} ${product.symbol}`;
  const facts = issuerFacts(product);
  const who = whoCanBuy(facts);
  const controls = mainPowers(facts);

  return (
    <article className="flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-stone p-5 sm:p-7">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h3 className="font-display text-3xl font-extrabold tracking-tight">{product.symbol}</h3>
          <p className="text-sm text-ink-muted">
            by <span className="font-semibold text-ink">{product.issuer}</span> · on Solana
          </p>
        </div>
        <ProductPrice live={live} />
      </header>

      <p className="mt-4 leading-relaxed">{facts.whatYouHold}</p>

      <dl className="mt-6 space-y-4 border-t border-ink/20 pt-6 text-sm leading-relaxed">
        <div>
          <dt className="font-semibold">Who can buy</dt>
          <dd className="mt-0.5">
            {who.summary}
            {who.professionals ? ` ${who.professionals}` : ""}
          </dd>
        </div>
        {controls ? (
          <div>
            <dt className="font-semibold">Issuer controls</dt>
            <dd className="mt-0.5">{controls}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-5 divide-y divide-line border-y border-line text-sm leading-relaxed">
        <details>
          <summary className={SUMMARY}>Restrictions, risks and redeeming</summary>
          <IssuerDetails facts={facts} className="pb-5" />
        </details>

        <details>
          <summary className={SUMMARY}>Token details</summary>
          <TokenDetails product={product} live={live} label={label} />
        </details>
      </div>

      <footer className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-3 pt-6">
        <Link
          href={`/trade?product=${product.id}`}
          className="rounded-full border-2 border-brand bg-brand px-5 py-2 text-sm font-semibold text-ivory hover:border-brand-hover hover:bg-brand-hover"
          aria-label={`View trade details for ${label}`}
        >
          View trade details
        </Link>
        <SelectionActions productId={product.id} productLabel={label} assetName={assetName} />
      </footer>
    </article>
  );
}

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function ProductPrice({ live }: { live: ProductLiveContext }) {
  const view = live.state === "live" || live.state === "stale" ? live.view : null;
  const market = view?.market ?? null;
  if (market && market.currentPrice !== null) {
    const stale = live.state === "stale" || market.providerStale;
    return (
      <div className="sm:text-right">
        <p className="text-xs font-semibold text-ink-muted">Token price</p>
        <p className="font-display text-2xl font-bold tabular-nums">{formatUsd(market.currentPrice)}</p>
        {market.priceChangePercentage24h !== null ? <Change pct={market.priceChangePercentage24h} /> : null}
        {stale ? <p className="text-xs text-ink-muted">Older price{market.lastUpdated ? `, from ${formatUtc(market.lastUpdated)}` : ""}</p> : null}
      </div>
    );
  }
  return (
    <div className="sm:text-right">
      <p className="text-xs font-semibold text-ink-muted">Token price</p>
      <p className="mt-0.5 text-sm font-semibold text-ink-muted">{live.state === "loading" ? "Loading price…" : "No price right now"}</p>
      {view && view.check.status !== "matched" ? (
        <p className="mt-1 max-w-[16rem] text-xs">CoinGecko’s details for this token don’t match ours, so its price is hidden.</p>
      ) : null}
    </div>
  );
}

const DT = "text-xs font-semibold text-ink-muted";

function TokenDetails({ product, live, label }: { product: TokenisedProduct; live: ProductLiveContext; label: string }) {
  const facts = issuerFacts(product);
  const view = live.state === "live" || live.state === "stale" ? live.view : null;
  const check = view?.check.status === "matched" ? view.check : null;
  const market = view?.market ?? null;
  return (
    <dl className="space-y-4 pb-5">
      <div>
        <dt className={DT}>Solana token address (mint)</dt>
        <dd className="mt-1 flex flex-wrap items-center gap-2">
          <code className="font-mono text-[0.8rem] break-all">{product.mint}</code>
          <CopyButton value={product.mint} label={`Copy ${label} token address`} />
          <External href={`https://explorer.solana.com/address/${product.mint}`}>Solana Explorer</External>
        </dd>
      </div>
      <div>
        <dt className={DT}>How the address was confirmed</dt>
        <dd className="mt-1">
          {facts.mintSource ? (
            <>
              The issuer publishes it: <External href={facts.mintSource.url}>{facts.mintSource.title}</External>.
            </>
          ) : (
            "Not confirmed with the issuer."
          )}{" "}
          {check ? `CoinGecko lists the same address${live.state === "live" ? "" : " (older check)"}.` : "CoinGecko’s listing can’t be checked right now."}
        </dd>
      </div>
      {facts.legalIssuer ? (
        <div>
          <dt className={DT}>Legal issuer</dt>
          <dd className="mt-1">{facts.legalIssuer}</dd>
        </div>
      ) : null}
      {market ? (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <dt className={DT}>Market cap, all networks</dt>
            <dd className="mt-1 font-semibold">{market.marketCap === null ? "Not provided" : formatUsdCompact(market.marketCap)}</dd>
          </div>
          <div>
            <dt className={DT}>24h volume, all networks</dt>
            <dd className="mt-1 font-semibold">{market.totalVolume === null ? "Not provided" : formatUsdCompact(market.totalVolume)}</dd>
          </div>
        </div>
      ) : null}
      {check ? (
        <div>
          <dt className={DT}>CoinGecko listing</dt>
          <dd className="mt-1">
            <External href={`https://www.coingecko.com/en/coins/${check.tokenId}`}>{check.tokenName}</External>
          </dd>
        </div>
      ) : null}
      <div>
        <dt className={DT}>Dates</dt>
        <dd className="mt-1">
          Issuer documents and token settings read {FACTS_READ_ON}.
          {live.state === "live" || live.state === "stale" ? ` Market data from ${formatUtc(market?.lastUpdated ?? live.fetchedAt)}.` : ""}
        </dd>
      </div>
    </dl>
  );
}
