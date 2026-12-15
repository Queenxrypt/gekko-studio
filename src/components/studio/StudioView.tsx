"use client";

import { useMemo } from "react";
import { computePlan } from "@/lib/studio/allocation";
import { SCENARIO_NAMES, type ScenarioId } from "@/lib/studio/draft";
import { buildProductFacts } from "@/lib/studio/facts";
import { parseUsdInput } from "@/lib/studio/units";
import { useHydrated, useStudioDraft } from "@/lib/studio/useStudioDraft";
import { AllocationChart } from "./AllocationChart";
import { PlanEditor, PortfolioValueField } from "./PlanEditor";
import { PurchasePreview } from "./PurchasePreview";
import { ScenarioComparison } from "./ScenarioComparison";
import { StudioProducts } from "./StudioProducts";

/**
 * Studio: a planning workspace. Everything is computed in the browser from
 * the catalogue, the user's own Studio products and the numbers they type.
 * No market data, wallet or transaction is involved.
 */
export function StudioView() {
  const hydrated = useHydrated();
  const { draft, studioIds, update, removeFromStudio, toggle, unknownCount } = useStudioDraft();
  const facts = useMemo(() => buildProductFacts(), []);

  const parsed = parseUsdInput(draft.valueInput);
  const valueCents = parsed.ok ? parsed.value : null;
  const plans = useMemo(
    () => ({
      a: computePlan(draft.scenarios.a.entries, valueCents),
      b: computePlan(draft.scenarios.b.entries, valueCents),
    }),
    [draft.scenarios.a.entries, draft.scenarios.b.entries, valueCents],
  );

  if (!hydrated) {
    return (
      <p role="status" className="mt-8 text-sm text-ink-muted">
        Opening your Studio…
      </p>
    );
  }

  const active = draft.active;
  const name = SCENARIO_NAMES[active];
  const setActive = (id: ScenarioId) => update((d) => ({ ...d, active: id }));

  return (
    <div>
      {unknownCount > 0 ? (
        <p className="mt-6 rounded-2xl border border-line bg-stone px-5 py-3 text-sm">
          {unknownCount === 1 ? "1 saved product is" : `${unknownCount} saved products are`} no longer in the catalogue,
          so {unknownCount === 1 ? "it is" : "they are"} not shown or planned.
        </p>
      ) : null}

      <StudioProducts
        studioIds={studioIds}
        onAdd={(id) => {
          if (!studioIds.includes(id)) toggle("studio", id);
        }}
        onRemove={removeFromStudio}
      />

      {studioIds.length > 0 ? (
        <>
          <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <PortfolioValueField valueInput={draft.valueInput} parsed={parsed} update={update} />
              <PlanEditor key={active} draft={draft} plan={plans[active]} facts={facts} update={update} />
            </div>
            <div className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:col-span-5">
              <AllocationChart plan={plans[active]} scenarioName={name} facts={facts} studioIds={studioIds} />
            </div>
          </div>

          <ScenarioComparison plans={plans} active={active} facts={facts} onEdit={setActive} />

          <PurchasePreview
            plan={plans[active]}
            scenarioName={name}
            facts={facts}
            valueError={parsed.ok ? null : parsed.reason}
          />
        </>
      ) : null}

      <section aria-label="About Studio" className="mt-8 max-w-[75ch] space-y-1.5 text-sm leading-snug text-ink-muted">
        <p>
          <strong className="font-semibold text-ink">Planning tool.</strong> Studio helps you experiment with
          hypothetical allocations. It doesn’t hold assets, carry out transactions or give investment advice.
        </p>
        <p>
          <strong className="font-semibold text-ink">Browser storage.</strong> Your products and plans are saved in this
          browser only. They aren’t synced across devices and may be lost if you clear this site’s data.
        </p>
      </section>
    </div>
  );
}
