"use client";

import { useState } from "react";
import { BUTTON, SECTION_TITLE } from "@/components/studio/ui";
import { formatSignedPercent, formatUsd, formatUtc } from "@/lib/format";
import { identityLabel, type Holding, type Portfolio, type PriceInfo } from "@/lib/portfolio/model";
import { formatCents } from "@/lib/studio/units";

const PROGRAM: Record<Holding["program"], string> = {
  native: "Native SOL",
  token: "Token program",
  "token-2022": "Token-2022",
  unknown: "Unknown program",
};

/** Display only. Sub-dollar prices keep up to six significant digits so they never round to $0.00. */
function formatPrice(usd: string): string {
  const n = Number(usd);
  if (n >= 1 || n === 0) return formatUsd(n);
  return `$${n.toPrecision(6).replace(/0+$/, "").replace(/\.$/, "")}`;
}

/** Group the whole part of an exact decimal string for reading. */
function groupAmount(amount: string): string {
  const [whole, fraction] = amount.split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${fraction ? `.${fraction}` : ""}`;
}

/** Unrecognised tokens shown before "Show all" (a wallet can hold thousands of unsolicited tokens). */
const UNRECOGNISED_SHOWN = 20;

export function HoldingsList({ portfolio }: { portfolio: Portfolio }) {
  const [showAll, setShowAll] = useState(false);
  const unrecognised = portfolio.holdings.filter((h) => h.identity.kind === "unrecognised");
  const hidden = showAll ? 0 : Math.max(0, unrecognised.length - UNRECOGNISED_SHOWN);
  const listed = hidden > 0 ? portfolio.holdings.slice(0, portfolio.holdings.length - hidden) : portfolio.holdings;
  return (
    <section aria-labelledby="portfolio-holdings-heading">
      <h2 id="portfolio-holdings-heading" className={SECTION_TITLE}>
        Holdings
      </h2>
      <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-ink-muted">
        Identified by exact Solana mint only, never by a token’s own name or symbol. A product’s price is CoinGecko’s price
        for that token, which is not the underlying company’s share price.
      </p>
      {listed.length === 0 ? (
        <p className="mt-4 text-sm font-semibold">No balances could be listed.</p>
      ) : (
        <ul className="mt-5 grid gap-3" data-testid="holdings">
          {listed.map((h) => (
            <HoldingRow key={h.mint ?? "sol"} h={h} />
          ))}
        </ul>
      )}
      {hidden > 0 ? (
        <button type="button" className={`${BUTTON} mt-3`} onClick={() => setShowAll(true)}>
          Show {hidden.toLocaleString("en-US")} more unrecognised token{hidden === 1 ? "" : "s"}
        </button>
      ) : null}
      {portfolio.hiddenEmptyAccounts > 0 ? (
        <p className="mt-3 text-xs text-ink-muted">
          {portfolio.hiddenEmptyAccounts.toLocaleString("en-US")} empty token account{portfolio.hiddenEmptyAccounts === 1 ? "" : "s"} for unrecognised
          tokens {portfolio.hiddenEmptyAccounts === 1 ? "is" : "are"} not listed.
        </p>
      ) : null}
    </section>
  );
}

function HoldingRow({ h }: { h: Holding }) {
  const id = h.identity;
  const unrecognised = id.kind === "unrecognised";
  return (
    <li
      className={`grid gap-3 rounded-3xl border px-5 py-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-start ${
        unrecognised ? "border-dashed border-ink/25 bg-ivory" : "border-line bg-stone"
      }`}
      data-holding={id.kind}
    >
      <div className="min-w-0">
        <p className="font-display text-lg font-bold tracking-tight">{identityLabel(id)}</p>
        {id.kind === "product" ? (
          <p className="text-sm text-ink-muted">
            Tokenised {id.assetName} · {id.categoryLabel} · <span className="whitespace-nowrap">{PROGRAM[h.program]}</span>
          </p>
        ) : id.kind === "unrecognised" ? (
          <p className="text-sm text-ink-muted">Not in the Gekko Studio catalogue · <span className="whitespace-nowrap">{PROGRAM[h.program]}</span></p>
        ) : (
          <p className="text-sm text-ink-muted">Not an RWA product · <span className="whitespace-nowrap">{PROGRAM[h.program]}</span></p>
        )}
        {h.mint ? (
          <p className="mt-1 font-mono text-xs break-all text-ink-muted">
            <span className="sr-only">Mint address </span>
            {h.mint}
          </p>
        ) : null}
        {id.kind === "product" && id.coingecko !== "confirmed" ? (
          <p className="mt-1 text-xs font-semibold">
            {id.coingecko === "confirmed-earlier"
              ? "CoinGecko mint check from an earlier read."
              : id.coingecko === "mismatch"
                ? "CoinGecko’s record does not match this mint."
                : "CoinGecko mint check not available."}
          </p>
        ) : null}
        {h.frozen ? <p className="mt-1 text-xs font-semibold text-cherry-deep">A token account holding this is frozen.</p> : null}
      </div>

      <div>
        <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Amount</p>
        {h.amount !== null ? (
          <p className="font-mono text-sm font-semibold break-all" data-testid="amount">
            {groupAmount(h.amount)}
          </p>
        ) : (
          <p className="text-sm font-semibold">Display amount unavailable</p>
        )}
        {h.multiplier !== null ? (
          <p className="text-xs text-ink-muted">Includes the issuer’s current Token-2022 multiplier ({h.multiplier}).</p>
        ) : null}
        {h.amount === null ? (
          <p className="text-xs text-ink-muted">
            {h.amountNote} Raw onchain units: <span className="font-mono break-all">{h.rawAmount}</span>
          </p>
        ) : null}
      </div>

      <div>
        <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Price and value</p>
        <PriceLine price={h.price} unrecognised={unrecognised} />
        {h.valueCents !== null ? (
          <p className="mt-1 text-sm">
            Value <span className="font-semibold">{formatCents(BigInt(h.valueCents))}</span>
            {h.valueBasis === "stale" ? <span className="ml-1 rounded-full bg-butter px-2 py-0.5 text-xs font-semibold">stale price</span> : null}
          </p>
        ) : null}
      </div>
    </li>
  );
}

function PriceLine({ price, unrecognised }: { price: PriceInfo; unrecognised: boolean }) {
  if (price.state === "none") {
    return <p className="text-sm">{unrecognised ? "Not priced" : `No price. ${price.reason}`}</p>;
  }
  const label = price.basis === "token" ? "Token price" : price.basis === "sol" ? "SOL price" : "USDC price";
  return (
    <div className="text-sm" data-price={price.state}>
      <p>
        {label} <span className="font-semibold">{formatPrice(price.usd)}</span>
        {price.state === "stale" ? <span className="ml-1 rounded-full bg-butter px-2 py-0.5 text-xs font-semibold">stale</span> : null}
      </p>
      {price.change24h !== null ? (
        <p className="text-xs text-ink-muted">
          {label} change, 24h: {formatSignedPercent(price.change24h)} (market movement, not your profit or loss)
        </p>
      ) : null}
      <p className="text-xs text-ink-muted">
        {price.state === "stale" ? `${price.reason} CoinGecko last updated this price ${formatUtc(price.at)}.` : `Updated ${formatUtc(price.at)}.`}
      </p>
    </div>
  );
}
