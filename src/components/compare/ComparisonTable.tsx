"use client";

import Link from "next/link";
import { CopyButton } from "@/components/asset/CopyButton";
import type { VenueMarket } from "@/lib/catalogue/live-types";
import {
  CELL_STATE_LABELS,
  pickedInCatalogueOrder,
  type CellSource,
  type CompareCell,
  type CompareRow,
  type ComparisonModel,
} from "@/lib/compare/model";
import { formatUsd, formatUsdCompact, formatUtc } from "@/lib/format";

/** Markets shown before "Show all". */
const VENUES_SHOWN = 4;

const SOURCE_LABEL: Record<CellSource, string> = { CoinGecko: "Source: CoinGecko", Research: "Source: Gekko research" };

/** The one source shared by every sourced cell given, or null when there are none or they differ. */
function sharedSource(cells: readonly (CompareCell | undefined)[]): CellSource | null {
  const found = new Set(cells.flatMap((c) => (c?.source ? [c.source] : [])));
  return found.size === 1 ? [...found][0] : null;
}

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
  /** Picked products. Columns follow the catalogue order, like the product buttons, not the order these were added. */
  productIds: readonly string[];
  studioIds: readonly string[];
  onRemove: (productId: string) => void;
  onToggleStudio: (productId: string) => void;
}) {
  const products = pickedInCatalogueOrder(model.products, productIds);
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
        className="@container relative snap-x scroll-pl-[7rem] overflow-x-auto rounded-[var(--radius-card)] border border-line bg-line sm:scroll-pl-[12rem]"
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
            {model.assetName} tokenised products side by side. Each section, row or value names its source: CoinGecko or
            Gekko’s research.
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
                Details
              </th>
              {products.map((p) => {
                const inStudio = studioIds.includes(p.id);
                const label = `${p.issuer} ${p.symbol}`;
                return (
                  <th key={p.id} scope="col" className="snap-start border-l border-line bg-stone px-4 py-4 text-left align-top font-normal">
                    <p className="text-[0.7rem] font-bold tracking-[0.2em] text-brand uppercase">Tokenised product</p>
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
                          inStudio ? "border-ink bg-ink text-ivory hover:border-brand-hover hover:bg-brand-hover" : "border-ink hover:bg-butter"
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
                        <Link href="/studio" className="text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2">
                          Open Studio
                        </Link>
                      ) : null}
                      <Link href={`/trade?product=${p.id}`} className="-my-1 inline-block py-1 text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2" aria-label={`View trade details for ${label}`}>
                        View trade details
                      </Link>
                    </p>
                  </th>
                );
              })}
            </tr>
          </thead>
          {model.groups.map((group) => {
            // Sources are named once, at the widest level they hold for: the section, else the row, else each value.
            const groupSource = sharedSource(group.rows.flatMap((row) => products.map((p) => row.cells[p.id])));
            return (
              <tbody key={group.key}>
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={products.length + 1}
                    className="bg-ink px-3 py-2 text-left text-xs font-bold tracking-[0.18em] text-ivory uppercase sm:px-4"
                  >
                    <span className="sticky left-3 inline-flex max-w-[calc(100cqw-1.5rem)] flex-wrap items-baseline gap-x-3 gap-y-0.5 sm:max-w-[calc(100cqw-2rem)]">
                      {group.label}
                      {groupSource ? (
                        <span className="font-semibold tracking-normal text-lavender normal-case">
                          <span className="sr-only">. </span>
                          {SOURCE_LABEL[groupSource]}
                        </span>
                      ) : null}
                    </span>
                  </th>
                </tr>
                {group.rows.map((row) => {
                  const rowSource = groupSource ? null : sharedSource(products.map((p) => row.cells[p.id]));
                  return (
                    <tr key={row.key}>
                      <th scope="row" className="sticky left-0 z-10 border-t border-line bg-stone px-3 py-2.5 text-left align-top font-semibold sm:px-4">
                        {row.label}
                        {row.help ? <span className="mt-0.5 block text-xs leading-snug font-normal text-ink-muted">{row.help}</span> : null}
                        {rowSource ? <span className="mt-1 block text-xs font-normal text-ink-muted">{SOURCE_LABEL[rowSource]}</span> : null}
                      </th>
                      {products.map((p) => (
                        <td key={p.id} className="border-t border-l border-line bg-ivory px-4 py-2.5 align-top">
                          <Cell row={row} cell={row.cells[p.id]} productLabel={`${p.issuer} ${p.symbol}`} showSource={!groupSource && !rowSource} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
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
  "unavailable-from-source": "border-2 border-danger text-danger",
  problem: "bg-danger text-ivory",
  loading: "border border-ink/20 text-ink-muted",
};

function Cell({
  row,
  cell,
  productLabel,
  showSource,
}: {
  row: CompareRow;
  cell: CompareCell | undefined;
  productLabel: string;
  /** False when the section or row already names the source. */
  showSource: boolean;
}) {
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
              {cell.copy ? <CopyButton value={cell.copy} label={`Copy ${productLabel} token address`} /> : null}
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
      {showSource && cell.source ? <p className="mt-1 text-xs text-ink-muted">{SOURCE_LABEL[cell.source]}</p> : null}
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function Flags({ v }: { v: VenueMarket }) {
  if (!v.isStale && !v.isAnomaly) return null;
  return (
    <span className="ml-1 inline-flex flex-wrap gap-1 align-middle">
      {v.isStale ? <span className="rounded-full bg-butter px-1.5 text-[0.65rem] font-bold uppercase">Old price</span> : null}
      {v.isAnomaly ? (
        <span className="rounded-full border border-danger px-1.5 text-[0.65rem] font-bold text-danger uppercase">Flagged by CoinGecko</span>
      ) : null}
    </span>
  );
}

/** One figure in a venue: muted label, bold value (or "not provided"). */
function Metric({ label, value }: { label: string; value: string | null }) {
  return (
    <>
      <dt className="text-ink-muted">{label}</dt>
      <dd className={value === null ? "text-ink-muted" : "font-semibold text-ink tabular-nums"}>{value ?? "not provided"}</dd>
    </>
  );
}

function VenueRow({ v, mode }: { v: VenueMarket; mode: "volume" | "depth" }) {
  return (
    <li className="border-t border-line py-1.5 first:border-t-0 first:pt-0">
      <p className="leading-snug">
        <span className="font-semibold">{v.venueName}</span> <span className="text-xs whitespace-nowrap text-ink-muted">{v.pair}</span>
        <Flags v={v} />
      </p>
      <dl className="mt-0.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-xs">
        {mode === "volume" ? (
          <>
            <Metric label="24h volume" value={v.volumeUsd === null ? null : formatUsdCompact(v.volumeUsd)} />
            <Metric label="Last trade" value={v.lastTradedAt ? formatUtc(v.lastTradedAt) : null} />
          </>
        ) : (
          <>
            <Metric label="Spread" value={v.bidAskSpreadPercentage === null ? null : `${v.bidAskSpreadPercentage.toFixed(2)}%`} />
            <Metric label="+2% depth" value={v.costToMoveUpUsd === null ? null : formatUsd(v.costToMoveUpUsd)} />
            <Metric label="−2% depth" value={v.costToMoveDownUsd === null ? null : formatUsd(v.costToMoveDownUsd)} />
          </>
        )}
      </dl>
      {mode === "volume" && v.tradeUrl ? (
        <a href={v.tradeUrl} target="_blank" rel="noopener noreferrer" className="-mt-0.5 -mb-1 inline-block py-1 text-xs font-semibold text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2">
          Venue page<span className="sr-only"> on {v.venueName} (opens in a new tab)</span>
        </a>
      ) : null}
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
          CoinGecko marks {[staleCount > 0 ? `${staleCount} as having an old price` : null, flaggedCount > 0 ? `${flaggedCount} as unusual` : null].filter(Boolean).join(" and ")}. Each one has a label.
        </p>
      ) : null}
      <ul className="mt-1.5 text-sm">
        {first.map((v, i) => (
          <VenueRow key={`${v.venueId}-${v.pair}-${i}`} v={v} mode={mode} />
        ))}
      </ul>
      {rest.length > 0 ? (
        <details className="mt-1">
          <summary className="cursor-pointer text-xs font-semibold text-brand underline-offset-2 hover:underline">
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
