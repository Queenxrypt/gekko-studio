"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getProductAssetId } from "@/lib/catalogue";
import type { CompareAssetOption, ComparisonModel } from "@/lib/compare/model";
import {
  COMPARE_LIMIT_PER_ASSET,
  compareIdsForAsset,
} from "@/lib/selection/selection";
import { useSelection } from "@/lib/selection/useSelection";
import { ComparisonTable } from "./ComparisonTable";
import { CompareStatusBanner } from "./CompareStatusBanner";

const LINK = "font-semibold text-cherry underline underline-offset-2";
const PANEL = "rounded-[var(--radius-card)] border-2 border-dashed border-ink/20 bg-stone px-6 py-8";

/**
 * Compare, driven entirely by the catalogue options and the comparison model
 * passed in. Nothing here names a specific asset. Picks live in the shared
 * selection store; each asset's picks are kept separately.
 */
export function CompareView({
  options,
  activeAssetId,
  model,
}: {
  options: readonly CompareAssetOption[];
  /** Asset from the URL, or null when none was chosen. */
  activeAssetId: string | null;
  /** Comparison for the active asset (null when there is no valid active asset). */
  model: ComparisonModel | null;
}) {
  const router = useRouter();
  const { selection, remove, addCompare, toggle, unknownCount } = useSelection();
  const [notice, setNotice] = useState<string | null>(null);

  const active = options.find((o) => o.id === activeAssetId) ?? null;
  const lastPicked = selection.compare.at(-1);
  const lastPickedAsset = lastPicked ? getProductAssetId(lastPicked) : undefined;

  // No asset in the URL: open the asset of the most recent pick, if any.
  useEffect(() => {
    if (activeAssetId === null && lastPickedAsset) {
      router.replace(`/compare?asset=${encodeURIComponent(lastPickedAsset)}`, { scroll: false });
    }
  }, [activeAssetId, lastPickedAsset, router]);

  const pickedIds = active ? compareIdsForAsset(selection, active.id, getProductAssetId) : [];
  const atLimit = pickedIds.length >= COMPARE_LIMIT_PER_ASSET;

  function pick(productId: string, picked: boolean, label: string) {
    setNotice(null);
    if (picked) {
      remove("compare", productId);
      return;
    }
    const outcome = addCompare(productId);
    if (outcome === "limit-reached") {
      setNotice(`Compare holds up to ${COMPARE_LIMIT_PER_ASSET} products per asset. Remove one to add ${label}.`);
    }
  }

  return (
    <div className="mt-8">
      <AssetSwitcher options={options} activeId={active?.id ?? null} countFor={(id) => compareIdsForAsset(selection, id, getProductAssetId).length} />

      {unknownCount > 0 ? (
        <p className="mt-4 rounded-2xl border border-line bg-stone px-5 py-3 text-sm">
          {unknownCount === 1 ? "1 saved product is" : `${unknownCount} saved products are`} no longer in the
          catalogue, so {unknownCount === 1 ? "it is" : "they are"} not shown.
        </p>
      ) : null}

      {activeAssetId !== null && !active ? (
        <div className={`mt-6 ${PANEL}`}>
          <p className="font-display text-xl font-bold">That asset is not in the catalogue.</p>
          <p className="mt-2 text-sm text-ink-muted">
            Choose an asset above, or <Link href="/discover" className={LINK}>browse Discover</Link>.
          </p>
        </div>
      ) : null}

      {activeAssetId === null ? (
        lastPickedAsset ? (
          <p role="status" className="mt-6 text-sm text-ink-muted">Opening your comparison…</p>
        ) : (
          <div className={`mt-6 ${PANEL}`}>
            <p className="font-display text-2xl font-bold">Nothing to compare yet.</p>
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted">
              Pick an underlying asset above to see its tokenised products on Solana, or{" "}
              <Link href="/discover" className={LINK}>browse Discover</Link> and use “Add to Compare” on an asset’s page.
            </p>
          </div>
        )
      ) : null}

      {active && model ? (
        <section aria-labelledby="compare-asset-heading" className="mt-8">
          <h2 id="compare-asset-heading" className="font-display text-3xl font-bold tracking-tight">
            {active.name} on Solana
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {active.productCount === 0
              ? "No tokenised products recorded."
              : `${active.productCount} tokenised ${active.productCount === 1 ? "product" : "products"} in the curated research mapping. Compare up to ${COMPARE_LIMIT_PER_ASSET}.`}{" "}
            <Link href={`/discover/${active.id}`} className={LINK}>View {active.name} in Discover</Link>
          </p>
          {model.priceNote ? (
            <p className="mt-3 max-w-prose rounded-2xl bg-butter px-4 py-3 text-sm font-semibold">{model.priceNote}</p>
          ) : null}

          {active.productCount === 0 ? (
            <div className={`mt-5 ${PANEL}`}>
              <p className="font-display text-xl font-bold">There is nothing to compare for {active.name} yet.</p>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-muted">
                Gekko Studio has not recorded a tokenised {active.name} product on Solana. Products appear here once
                their Solana mint is recorded from a sourced mapping.
              </p>
            </div>
          ) : (
            <>
              <CompareStatusBanner model={model} />
              <ProductPicker
                model={model}
                pickedIds={pickedIds}
                atLimit={atLimit}
                onPick={pick}
              />
              <p role="status" className={notice ? "mt-3 text-sm font-semibold text-cherry-deep" : "sr-only"}>
                {notice ?? ""}
              </p>

              {active.productCount === 1 ? (
                <p className="mt-5 rounded-2xl bg-butter px-5 py-4 text-sm leading-relaxed">
                  <strong>Only one Solana product is recorded for {active.name}.</strong> There is no other Solana
                  product to compare it with yet.
                </p>
              ) : null}

              {pickedIds.length === 0 ? (
                <div className={`mt-6 ${PANEL}`}>
                  <p className="font-display text-xl font-bold">No {active.name} products in Compare yet.</p>
                  <p className="mt-2 text-sm text-ink-muted">Add products with the buttons above.</p>
                </div>
              ) : (
                <>
                  {pickedIds.length === 1 && active.productCount > 1 ? (
                    <p className="mt-5 rounded-2xl border-2 border-ink bg-ivory px-5 py-4 text-sm leading-relaxed">
                      <strong>Add one more product to compare.</strong> Pick another {active.name} product above to see
                      them side by side.
                    </p>
                  ) : null}
                  <ComparisonTable
                    model={model}
                    productIds={pickedIds}
                    studioIds={selection.studio}
                    onRemove={(id) => {
                      setNotice(null);
                      remove("compare", id);
                    }}
                    onToggleStudio={(id) => toggle("studio", id)}
                  />
                </>
              )}

              <p className="mt-6 rounded-2xl bg-butter px-5 py-4 text-sm leading-relaxed">
                <strong>A comparison, not a recommendation.</strong> Gekko Studio does not rank or score products. A
                CoinGecko listing, price or market does not mean a product can be bought here, or that it is
                available to you. Purchase checks have not run.
              </p>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}

function AssetSwitcher({
  options,
  activeId,
  countFor,
}: {
  options: readonly CompareAssetOption[];
  activeId: string | null;
  countFor: (assetId: string) => number;
}) {
  return (
    <nav aria-label="Underlying asset">
      <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Underlying asset</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const current = o.id === activeId;
          const picked = countFor(o.id);
          return (
            <li key={o.id}>
              <Link
                href={`/compare?asset=${encodeURIComponent(o.id)}`}
                aria-current={current ? "page" : undefined}
                scroll={false}
                className={`flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                  current ? "border-ink bg-ink text-ivory" : "border-ink/25 bg-ivory text-ink hover:border-ink hover:bg-butter"
                }`}
              >
                {o.name}
                <span className={`text-xs font-normal ${current ? "text-ivory/75" : "text-ink-muted"}`}>
                  {o.productCount === 0
                    ? "no Solana products"
                    : `${o.productCount} on Solana${picked > 0 ? ` · ${picked} picked` : ""}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ProductPicker({
  model,
  pickedIds,
  atLimit,
  onPick,
}: {
  model: ComparisonModel;
  pickedIds: readonly string[];
  atLimit: boolean;
  onPick: (productId: string, picked: boolean, label: string) => void;
}) {
  return (
    <div className="mt-5">
      <p className="text-sm font-semibold">
        Products in Compare: {pickedIds.length} of {Math.min(model.products.length, COMPARE_LIMIT_PER_ASSET)}
        {atLimit ? <span className="font-normal text-ink-muted"> · limit reached, remove one to add another</span> : null}
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {model.products.map((p) => {
          const picked = pickedIds.includes(p.id);
          const label = `${p.issuer} ${p.symbol}`;
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={picked}
                aria-label={picked ? `Remove ${label} from Compare` : `Add ${label} to Compare`}
                onClick={() => onPick(p.id, picked, label)}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                  picked
                    ? "border-ink bg-ink text-ivory hover:border-cherry-deep hover:bg-cherry-deep"
                    : atLimit
                      ? "border-ink/25 bg-transparent text-ink-muted"
                      : "border-ink bg-transparent text-ink hover:bg-butter"
                }`}
              >
                <span aria-hidden="true">{picked ? "✓" : "+"}</span>
                {p.symbol}
                <span className={picked ? "font-normal text-ivory/80" : "font-normal text-ink-muted"}>· {p.issuer}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
