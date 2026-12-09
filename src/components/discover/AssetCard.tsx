import Link from "next/link";
import type { AssetSummary } from "@/lib/catalogue/discover";
import type { AssetLiveSummary } from "@/lib/catalogue/live-types";
import { CATEGORY_LABELS } from "@/lib/catalogue/types";
import { formatUtc } from "@/lib/format";
import { AssetGraphic } from "./AssetGraphic";
import { getAssetTheme, getGraphicKind } from "./assetTheme";

/**
 * Hybrid asset card: an expressive colour panel on top, structured facts
 * below. Shows identity and mapped Solana product/issuer counts only.
 * It never shows a price: the underlying asset's price is not a tokenised
 * product price.
 */
export function AssetCard({
  summary,
  live = null,
  loading = false,
}: {
  summary: AssetSummary;
  /** Live CoinGecko cross-check summary, if enabled for this asset. */
  live?: AssetLiveSummary | null;
  loading?: boolean;
}) {
  const { asset, productCount, issuerCount } = summary;
  const theme = getAssetTheme(asset.id);
  const mapped = productCount > 0;

  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-stone transition-transform duration-200 hover:-translate-y-1 focus-within:-translate-y-1">
      <div className={`relative h-40 overflow-hidden ${theme.panel} ${theme.ink}`}>
        <AssetGraphic
          kind={getGraphicKind(asset.category)}
          accentClass={theme.accent}
          className="absolute -right-2 -bottom-2 size-36"
        />
        <span
          className={`absolute top-4 left-4 rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase ${theme.chip}`}
        >
          {CATEGORY_LABELS[asset.category]}
        </span>
        <p
          aria-hidden="true"
          className="absolute bottom-3 left-4 font-display text-6xl leading-none font-extrabold tracking-[-0.05em]"
        >
          {asset.ticker}
        </p>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-2xl font-bold tracking-tight">
          <Link
            href={`/discover/${asset.id}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {asset.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-ink-muted">
          {asset.ticker} · {asset.tickerContext}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
          <div className="bg-ivory px-3 py-2.5">
            <dt className="text-[0.7rem] font-semibold tracking-wide text-ink-muted uppercase">
              Solana products
            </dt>
            <dd className="mt-0.5 font-display text-2xl font-bold">
              {mapped ? productCount : <NotMapped />}
            </dd>
          </div>
          <div className="bg-ivory px-3 py-2.5">
            <dt className="text-[0.7rem] font-semibold tracking-wide text-ink-muted uppercase">
              Issuers
            </dt>
            <dd className="mt-0.5 font-display text-2xl font-bold">
              {mapped ? issuerCount : <NotMapped />}
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-xs text-ink-muted">
          {sourceLine(mapped, live, loading)}
        </p>

        <p className="mt-auto pt-4 text-sm font-semibold text-cherry">
          View asset{" "}
          <span
            aria-hidden="true"
            className="inline-block transition-transform group-hover:translate-x-1"
          >
            →
          </span>
        </p>
      </div>
    </article>
  );
}

function NotMapped() {
  return (
    <span className="text-base font-semibold text-ink-muted">Not mapped</span>
  );
}

/** Where the counts come from, and the live CoinGecko check result. */
function sourceLine(
  mapped: boolean,
  live: AssetLiveSummary | null,
  loading: boolean,
): string {
  if (!mapped) return "No Solana mapping recorded yet.";
  const curated = "Counts from the curated research mapping.";
  if (!live || live.state === "not-integrated") {
    return loading ? `${curated} Checking CoinGecko…` : `${curated} Not checked live.`;
  }
  if (live.state === "unavailable") return `${curated} Live CoinGecko check unavailable.`;
  const at = live.at ? formatUtc(live.at) : "an unknown time";
  if (live.state === "stale") {
    return `${curated} ${live.matched} of ${live.total} matched CoinGecko by Solana mint (stale, from ${at}).`;
  }
  return `${curated} ${live.matched} of ${live.total} matched CoinGecko by Solana mint, ${at}.`;
}
