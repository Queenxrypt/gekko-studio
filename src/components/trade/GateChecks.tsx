import type { CheckOutcome, GateCheck } from "@/lib/trade/gate";

const OUTCOME: Record<CheckOutcome, { label: string; pill: string; icon: string; mark: string }> = {
  pass: { label: "Passed", pill: "bg-ink text-ivory", icon: "bg-ink text-ivory", mark: "✓" },
  fail: { label: "Failed", pill: "border border-cherry bg-ivory text-cherry", icon: "border-2 border-cherry bg-ivory text-cherry", mark: "!" },
  unresolved: { label: "Unresolved", pill: "bg-blush/70 text-ink", icon: "border border-ink/25 bg-ivory text-ink-muted", mark: "?" },
};

/**
 * The six purchase checks (PRODUCT_SPEC.md §10), each with its own result
 * and reason. Facts gathered for a check sit under it; nothing is scored.
 */
export function GateChecks({ checks }: { checks: readonly GateCheck[] }) {
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-ivory">
      {checks.map((c) => {
        const o = OUTCOME[c.outcome];
        return (
          <li key={c.id} className="px-4 py-4 sm:px-5" data-check={c.id} data-outcome={c.outcome}>
            <div className="flex flex-wrap items-start gap-3">
              <span aria-hidden="true" className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${o.icon}`}>
                {o.mark}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono text-xs font-semibold text-ink-muted">{c.id}</span>
                  <span className="font-semibold">{c.name}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${o.pill}`}>{o.label}</span>
                </p>
                <p className="mt-1 text-sm leading-relaxed">{c.summary}</p>
                {c.evidence.length > 0 ? (
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer font-semibold text-cherry">What was checked</summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-muted">
                      {c.evidence.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
