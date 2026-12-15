import Link from "next/link";
import type { AssetSummary } from "@/lib/catalogue/discover";
import type { AssetPrice } from "@/lib/catalogue/live-types";
import { CATEGORY_SINGULAR } from "@/lib/catalogue/types";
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
    <article className="group relative flex w-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-stone transition-transform duration-200 hover:-translate-y-1 has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-cherry">
      <div className={`relative h-32 overflow-hidden ${theme.panel} ${theme.ink}`}>
        <AssetGraphic kind={getGraphicKind(asset.category)} accentClass={theme.accent} className="absolute -right-2 -bottom-2 size-32" />
        <span className={`absolute top-4 left-4 rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase ${theme.chip}`}>
          {CATEGORY_SINGULAR[asset.category]}
        </span>
        <p aria-hidden="true" className="absolute bottom-3 left-4 font-display text-4xl leading-none font-extrabold tracking-[-0.05em]">
          {asset.ticker}
        </p>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[1.75rem] leading-tight font-extrabold tracking-tight">
          <Link href={`/discover/${asset.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {asset.name}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{asset.description}</p>

        <div className="pt-4">
          <PriceTag price={price} loading={loading} />
        </div>

        {/* Supporting detail, quieter than the name and price. mt-auto keeps "View asset" at the same place on every card in a row. */}
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-xs text-ink-muted">
            <span className="font-semibold">
              {productCount} tokenised {productCount === 1 ? "product" : "products"}
            </span>
            {issuers.length > 0 ? ` · ${issuers.length === 1 ? "1 issuer" : `${issuers.length} issuers`}` : ""}
          </p>
          {products.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={`Tokenised ${asset.name} products`}>
              {products.map((p) => (
                <li key={p.id} className="rounded-full border border-line bg-ivory px-2.5 py-0.5 text-xs">
                  <span className="font-semibold">{p.symbol}</span> <span className="text-ink-muted">{p.issuer}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* Visible cue only: the whole card is already the link, named after the asset. */}
        <p aria-hidden="true" className="mt-auto pt-4 text-sm font-semibold text-cherry">
          <span className="group-hover:underline group-hover:underline-offset-4">View asset</span>{" "}
          <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
        </p>
      </div>
    </article>
  );
}
