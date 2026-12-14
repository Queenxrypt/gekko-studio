import Link from "next/link";
import type { AssetSummary } from "@/lib/catalogue/discover";
import type { AssetPrice } from "@/lib/catalogue/live-types";
import { CATEGORY_LABELS } from "@/lib/catalogue/types";
import { AssetGraphic } from "./AssetGraphic";
import { getAssetTheme, getGraphicKind } from "./assetTheme";
import { PriceTag } from "./PriceTag";

/**
 * Asset card: artwork, name, what it is, tokenised market price, and which
 * issuers offer a token for it. Purchase status never appears here.
 */
export function AssetCard({ summary, price = null, loading = false }: { summary: AssetSummary; price?: AssetPrice | null; loading?: boolean }) {
  const { asset, products, productCount } = summary;
  const theme = getAssetTheme(asset.id);
  const issuers = [...new Set(products.map((p) => p.issuer))];

  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-stone transition-transform duration-200 hover:-translate-y-1 focus-within:-translate-y-1">
      <div className={`relative h-32 overflow-hidden ${theme.panel} ${theme.ink}`}>
        <AssetGraphic kind={getGraphicKind(asset.category)} accentClass={theme.accent} className="absolute -right-2 -bottom-2 size-32" />
        <span className={`absolute top-4 left-4 rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase ${theme.chip}`}>
          {CATEGORY_LABELS[asset.category]}
        </span>
        <p aria-hidden="true" className="absolute bottom-3 left-4 font-display text-5xl leading-none font-extrabold tracking-[-0.05em]">
          {asset.ticker}
        </p>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-2xl leading-tight font-bold tracking-tight">
          <Link href={`/discover/${asset.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {asset.name}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{asset.description}</p>

        <div className="mt-auto pt-4">
          <PriceTag price={price} loading={loading} />
        </div>

        <p className="mt-4 border-t border-line pt-3 text-sm">
          <span className="font-semibold">
            {productCount} tokenised {productCount === 1 ? "product" : "products"}
          </span>
          <span className="text-ink-muted"> · {issuers.join(", ")}</span>
        </p>
      </div>
    </article>
  );
}
