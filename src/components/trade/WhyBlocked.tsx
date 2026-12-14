import type { GateResult } from "@/lib/trade/gate";
import { summariseGate } from "@/lib/trade/plain-summary";

/** Beginner summary of the live gate result. Renders nothing when every check passed. */
export function WhyBlocked({ gate }: { gate: GateResult }) {
  const summary = summariseGate(gate);
  if (!summary) return null;
  return (
    <section aria-labelledby="why-blocked-heading" className="rounded-[var(--radius-card)] bg-butter p-5 sm:p-7" data-testid="why-blocked">
      <h2 id="why-blocked-heading" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
        You can’t buy this here right now
      </h2>
      <div className="mt-4 grid gap-5 text-sm leading-relaxed md:grid-cols-2">
        <Reasons title="Problems found" items={summary.problems} />
        <Reasons title="Not confirmed by Gekko Studio" items={summary.unconfirmed} />
      </div>
      <p className="mt-4 max-w-[70ch] text-sm leading-relaxed">
        <span className="font-semibold">A live quote does not change this.</span> It only shows a possible price. It does not mean the
        product is safe, that the issuer approves, or that you are allowed to buy.
      </p>
    </section>
  );
}

function Reasons({ title, items }: { title: string; items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1.5 list-disc space-y-1 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
