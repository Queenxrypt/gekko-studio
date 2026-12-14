"use client";

import Link from "next/link";
import { CopyButton } from "@/components/asset/CopyButton";
import type { VenueMarket } from "@/lib/catalogue/live-types";
import {
  CELL_STATE_LABELS,
  type CompareCell,
  type CompareRow,
  type ComparisonModel,
} from "@/lib/compare/model";
import { formatUsd, formatUsdCompact, formatUtc } from "@/lib/format";

/** Markets shown before "Show all". */
const VENUES_SHOWN = 4;

/**
 * Side-by-side table: one column per picked product, one row per field.
 * Wide on desktop; on small screens the product columns scroll sideways while
 * the field labels stay pinned on the left.
 */
export function ComparisonTable({
  model,
  productIds,
  studioIds,
  onRemove,
  onToggleStudio,
}: {
  model: ComparisonModel;
  /** Picked products, in the order they were added. */
  productIds: readonly string[];
  studioIds: readonly string[];
  onRemove: (productId: string) => void;
  onToggleStudio: (productId: string) => void;
}) {
  const products = productIds.flatMap((id) => model.products.find((p) => p.id === id) ?? []);
  const scrollHint = products.length > 1;

  return (
    <div className="mt-6">
      {scrollHint ? (
        <p className="mb-2 text-xs font-semibold text-ink-muted lg:hidden" aria-hidden="true">
          Swipe sideways to see all {products.length} products →
        </p>
      ) : null}
      {/* relative: keeps the absolutely positioned sr-only labels inside this scroller, so they cannot widen the page. */}
      <div
        className="relative snap-x scroll-pl-[7rem] overflow-x-auto rounded-[var(--radius-card)] border border-line bg-line sm:scroll-pl-[12rem]"
        role="region"
        aria-label={`Comparison of ${products.length} ${model.assetName} products`}
        tabIndex={0}
      >
        {/* Small screens: narrow columns so the next product peeks in from the right edge. */}
        <table
          className="w-full min-w-[calc(7rem+var(--cols)*12.5rem)] table-fixed border-separate border-spacing-0 text-sm sm:min-w-[calc(12rem+var(--cols)*15rem)] lg:min-w-[calc(12rem+var(--cols)*13.5rem)]"
          style={{ "--cols": products.length } as React.CSSProperties}
        >
          <caption className="sr-only">
            {model.assetName} tokenised products compared field by field. Values come from CoinGecko or the curated
            research mapping, as marked in each cell.
          </caption>
          <colgroup>
            <col className="w-[7rem] sm:w-[12rem]" />
            {products.map((p) => (
              <col key={p.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-20 bg-stone px-3 py-4 text-left align-bottom text-xs font-semibold tracking-wide text-ink-muted uppercase sm:px-4">
                Field
              </th>
              {products.map((p) => {
                const inStudio = studioIds.includes(p.id);
                const label = `${p.issuer} ${p.symbol}`;
                return (
                  <th key={p.id} scope="col" className="snap-start border-l border-line bg-stone px-4 py-4 text-left align-top font-normal">
                    <p className="text-[0.7rem] font-bold tracking-[0.2em] text-cherry uppercase">Tokenised product</p>
                    <p className="mt-1 font-display text-2xl leading-tight font-extrabold tracking-tight">{p.symbol}</p>
                    <p className="text-sm text-ink-muted">
                      Issuer <span className="font-semibold text-ink">{p.issuer}</span>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleStudio(p.id)}
                        aria-pressed={inStudio}
                        aria-label={inStudio ? `Remove ${label} from Studio` : `Add ${label} to Studio`}
                        className={`rounded-full border-2 px-3 py-1 text-xs font-semibold transition-colors ${
                          inStudio ? "border-ink bg-ink text-ivory hover:border-cherry-deep hover:bg-cherry-deep" : "border-ink hover:bg-butter"
                        }`}
                      >
                        {inStudio ? "✓ In Studio" : "+ Add to Studio"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(p.id)}
                        aria-label={`Remove ${label} from Compare`}
                        className="rounded-full border-2 border-ink/25 px-3 py-1 text-xs font-semibold hover:border-ink hover:bg-butter"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                      {inStudio ? (
                        <Link href="/studio" className="text-cherry underline underline-offset-2">
                          Open Studio
                        </Link>
                      ) : null}
                      <Link href={`/trade?product=${p.id}`} className="text-cherry underline underline-offset-2" aria-label={`View ${label} in Trade`}>
                        View in Trade
                      </Link>
                    </p>
                  </th>
                );
              })}
            </tr>
          </thead>
          {model.groups.map((group) => (
            <tbody key={group.key}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={products.length + 1}
                  className="bg-ink px-3 py-2 text-left text-xs font-bold tracking-[0.18em] text-ivory uppercase sm:px-4"
                >
                  <span className="sticky left-3">{group.label}</span>
                </th>
              </tr>
              {group.rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row" className="sticky left-0 z-10 border-t border-line bg-stone px-3 py-3 text-left align-top font-semibold sm:px-4">
                    {row.label}
                    {row.help ? <span className="mt-1 block text-xs leading-snug font-normal text-ink-muted">{row.help}</span> : null}
                  </th>
                  {products.map((p) => (
                    <td key={p.id} className="border-t border-l border-line bg-ivory px-4 py-3 align-top">
                      <Cell row={row} cell={row.cells[p.id]} productLabel={`${p.issuer} ${p.symbol}`} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}

const STATE_PILL: Record<Exclude<CompareCell["state"], "value">, string> = {
  stale: "bg-butter text-ink",
  "not-provided": "border border-ink/30 text-ink",
  "not-available": "border border-ink/30 text-ink",
  "not-checked": "border border-dashed border-ink/50 text-ink",
  "unavailable-from-source": "border-2 border-cherry text-cherry-deep",
  problem: "bg-cherry text-ivory",
  loading: "border border-ink/20 text-ink-muted",
};

function Cell({ row, cell, productLabel }: { row: CompareRow; cell: CompareCell | undefined; productLabel: string }) {
  if (!cell) {
    return <span className="text-ink-muted">Not available</span>;
  }
  const showValue = cell.state === "value" || cell.state === "stale";
  return (
    <div className="min-w-0">
      {cell.state !== "value" ? (
        <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[0.7rem] font-bold tracking-wide uppercase ${STATE_PILL[cell.state]}`}>
          {CELL_STATE_LABELS[cell.state]}
        </span>
      ) : null}

      {showValue && cell.venues ? (
        <VenueList mode={row.key === "spread-depth" ? "depth" : "volume"} venues={cell.venues} summary={cell.text} productLabel={productLabel} />
      ) : showValue && cell.text ? (
        row.key === "mint" ? (
          <div>
            <code className="block font-mono text-[0.78rem] leading-relaxed break-all">{cell.text}</code>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {cell.copy ? <CopyButton value={cell.copy} label={`Copy ${productLabel} mint address`} /> : null}
              {cell.href ? <ExternalLink href={cell.href}>Solana Explorer</ExternalLink> : null}
            </div>
          </div>
        ) : cell.href ? (
          <ExternalLink href={cell.href}>{cell.text}</ExternalLink>
        ) : (
          <p className={row.key === "price" ? "font-display text-xl font-bold" : "font-semibold"}>{cell.text}</p>
        )
      ) : cell.text ? (
        <p className="font-semibold">{cell.text}</p>
      ) : null}

      {cell.note ? <p className="mt-1 text-xs leading-snug text-ink-muted">{cell.note}</p> : null}
      {cell.source ? (
        <p className="mt-1 text-[0.68rem] font-semibold tracking-wide text-ink-muted uppercase">
          {cell.source === "CoinGecko" ? "Source: CoinGecko" : "Source: research"}
        </p>
      ) : null}
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-cherry underline underline-offset-2">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function Flags({ v }: { v: VenueMarket }) {
  if (!v.isStale && !v.isAnomaly) return null;
  return (
    <span className="ml-1 inline-flex flex-wrap gap-1 align-middle">
      {v.isStale ? <span className="rounded-full bg-butter px-1.5 text-[0.65rem] font-bold uppercase">Stale</span> : null}
      {v.isAnomaly ? (
        <span className="rounded-full border border-cherry px-1.5 text-[0.65rem] font-bold text-cherry-deep uppercase">Flagged by CoinGecko</span>
      ) : null}
    </span>
  );
}

function VenueRow({ v, mode }: { v: VenueMarket; mode: "volume" | "depth" }) {
  const missing = <span className="text-ink-muted">not provided</span>;
  return (
    <li className="border-t border-line py-1.5 first:border-t-0 first:pt-0">
      <p className="font-semibold">
        {v.venueName} <span className="font-normal text-ink-muted">{v.pair}</span>
        <Flags v={v} />
      </p>
      {mode === "volume" ? (
        <p className="text-xs text-ink-muted">
          24h volume {v.volumeUsd === null ? missing : formatUsdCompact(v.volumeUsd)} · last trade{" "}
          {v.lastTradedAt ? formatUtc(v.lastTradedAt) : missing}
          {v.tradeUrl ? (
            <>
              {" · "}
              <a href={v.tradeUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-cherry underline underline-offset-2">
                venue page<span className="sr-only"> on {v.venueName} (opens in a new tab)</span>
              </a>
            </>
          ) : null}
        </p>
      ) : (
        <p className="text-xs text-ink-muted">
          Spread {v.bidAskSpreadPercentage === null ? missing : `${v.bidAskSpreadPercentage.toFixed(2)}%`} · +2%{" "}
          {v.costToMoveUpUsd === null ? missing : formatUsd(v.costToMoveUpUsd)} · −2%{" "}
          {v.costToMoveDownUsd === null ? missing : formatUsd(v.costToMoveDownUsd)}
        </p>
      )}
    </li>
  );
}

function VenueList({
  venues,
  mode,
  summary,
  productLabel,
}: {
  venues: readonly VenueMarket[];
  mode: "volume" | "depth";
  summary: string | null;
  productLabel: string;
}) {
  const first = venues.slice(0, VENUES_SHOWN);
  const rest = venues.slice(VENUES_SHOWN);
  // Counted over every market, including those under "Show more", so no flag is hidden.
  const staleCount = venues.filter((v) => v.isStale).length;
  const flaggedCount = venues.filter((v) => v.isAnomaly).length;
  return (
    <div>
      {mode === "volume" && summary ? (
        <p className="font-semibold">
          {summary} <span className="text-xs font-normal text-ink-muted">· CoinGecko’s order, by volume</span>
        </p>
      ) : null}
      {mode === "volume" && (staleCount > 0 || flaggedCount > 0) ? (
        <p className="mt-0.5 text-xs text-ink-muted">
          CoinGecko marks {[staleCount > 0 ? `${staleCount} as stale` : null, flaggedCount > 0 ? `${flaggedCount} as anomalous (flagged)` : null].filter(Boolean).join(" and ")}. They are listed with a label.
        </p>
      ) : null}
      <ul className="mt-1 text-sm">
        {first.map((v, i) => (
          <VenueRow key={`${v.venueId}-${v.pair}-${i}`} v={v} mode={mode} />
        ))}
      </ul>
      {rest.length > 0 ? (
        <details className="mt-1">
          <summary className="cursor-pointer text-xs font-semibold text-cherry">
            Show {rest.length} more<span className="sr-only"> markets for {productLabel}</span>
          </summary>
          <ul className="mt-1 text-sm">
            {rest.map((v, i) => (
              <VenueRow key={`${v.venueId}-${v.pair}-${i + VENUES_SHOWN}`} v={v} mode={mode} />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
