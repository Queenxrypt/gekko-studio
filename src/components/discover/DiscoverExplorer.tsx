"use client";

import { useId, useMemo, useState } from "react";
import { CoinGeckoAttribution } from "@/components/attribution/CoinGeckoAttribution";
import { KeyTerms } from "@/components/education/KeyTerms";
import {
  CATEGORY_FILTERS,
  countByCategory,
  filterAssets,
  type AssetSummary,
  type CategoryFilter,
} from "@/lib/catalogue/discover";
import type { AssetPrice } from "@/lib/catalogue/live-types";
import { AssetCard } from "./AssetCard";

/** Search plus category filters, applied together, over the asset catalogue. */
export function DiscoverExplorer({
  summaries,
  prices = null,
}: {
  summaries: readonly AssetSummary[];
  /** Tokenised market price per asset ID; null while loading. */
  prices?: Record<string, AssetPrice> | null;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const searchId = useId();

  const results = useMemo(
    () => filterAssets(summaries, { query, category }),
    [summaries, query, category],
  );
  const counts = useMemo(
    () => countByCategory(summaries, query),
    [summaries, query],
  );

  const activeLabel =
    CATEGORY_FILTERS.find((f) => f.id === category)?.label ?? "All";

  return (
    <section aria-labelledby="catalogue-heading" className="mt-1 lg:mt-1">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <h2
            id="catalogue-heading"
            className="font-display text-3xl font-bold tracking-tight"
          >
            Explore assets
          </h2>
          <KeyTerms />
        </div>

        <div className="relative w-full md:max-w-sm">
          <label htmlFor={searchId} className="sr-only">
            Search assets, tickers, categories, issuers or products
          </label>
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4" />
          </svg>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Apple, TSLA, gold, Ondo…"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-full border-2 border-ink bg-ivory py-3 pr-4 pl-12 text-base placeholder:text-ink-muted/80 focus-visible:outline-offset-2"
          />
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter by category"
        className="mt-5 flex flex-wrap gap-2"
      >
        {CATEGORY_FILTERS.map((filter) => {
          const pressed = filter.id === category;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => setCategory(filter.id)}
              className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                pressed
                  ? "border-brand bg-brand text-ivory"
                  : "border-ink/15 bg-stone text-ink hover:border-ink"
              }`}
            >
              {filter.label}
              <span
                className={`rounded-full px-1.5 text-xs ${
                  pressed ? "bg-ink/20" : "bg-ink/5"
                }`}
              >
                {counts[filter.id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p role="status" aria-live="polite" className="text-sm text-ink-muted">
          {results.length === 1
            ? "Showing 1 asset"
            : `Showing ${results.length} assets`}
          {category !== "all" ? ` in ${activeLabel}` : ""}
          {query.trim() ? ` matching “${query.trim()}”` : ""}.
        </p>
        <CoinGeckoAttribution context="Indicative prices across tracked tokenised products and networks." />
      </div>

      {results.length > 0 ? (
        <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {results.map((summary) => (
            <li key={summary.asset.id} className="flex">
              <AssetCard summary={summary} price={prices?.[summary.asset.id] ?? null} loading={prices === null} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyResults
          category={category}
          activeLabel={activeLabel}
          hasQuery={query.trim() !== ""}
          onReset={() => {
            setQuery("");
            setCategory("all");
          }}
        />
      )}
    </section>
  );
}

function EmptyResults({
  category,
  activeLabel,
  hasQuery,
  onReset,
}: {
  category: CategoryFilter;
  activeLabel: string;
  hasQuery: boolean;
  onReset: () => void;
}) {
  const message =
    category !== "all" && !hasQuery
      ? `No ${activeLabel} are in the catalogue yet.`
      : "No assets match this search.";
  return (
    <div className="mt-5 rounded-[var(--radius-card)] border-2 border-dashed border-ink/20 bg-stone px-6 py-10 text-center">
      <p className="font-display text-xl font-bold">{message}</p>
      <p className="mt-1 text-sm text-ink-muted">
        Try another name, ticker, issuer or category.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-4 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-ivory hover:bg-brand-hover"
      >
        Clear search and filters
      </button>
    </div>
  );
}
