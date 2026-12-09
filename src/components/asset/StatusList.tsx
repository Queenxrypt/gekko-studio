import type { ProductStatus, StatusTone } from "@/lib/catalogue/types";

const TONE: Record<
  StatusTone,
  { icon: string; pill: string; row: string }
> = {
  confirmed: {
    icon: "bg-ink text-ivory",
    pill: "bg-ink text-ivory",
    row: "",
  },
  problem: {
    icon: "border-2 border-cherry bg-ivory text-cherry",
    pill: "border border-cherry bg-ivory text-cherry",
    row: "bg-butter/40",
  },
  recorded: {
    icon: "bg-butter text-ink",
    pill: "bg-butter text-ink",
    row: "",
  },
  unchecked: {
    icon: "border border-ink/25 bg-ivory text-ink-muted",
    pill: "border border-ink/20 bg-ivory text-ink-muted",
    row: "",
  },
  blocked: {
    icon: "bg-cherry text-ivory",
    pill: "bg-cherry text-ivory",
    row: "bg-blush/45",
  },
};

function ToneIcon({ tone }: { tone: StatusTone }) {
  if (tone === "blocked") {
    // Lock: the purchase is blocked, not "failed".
    return (
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
    );
  }
  if (tone === "confirmed") {
    return <span className="text-sm leading-none font-bold">✓</span>;
  }
  if (tone === "problem") {
    return <span className="text-sm leading-none font-bold">!</span>;
  }
  if (tone === "recorded") {
    return <span className="text-sm leading-none font-bold">◐</span>;
  }
  return <span className="text-sm leading-none font-bold">○</span>;
}

/**
 * The six distinct availability states. Each label names the check
 * neutrally; the pill states its current status and the detail explains it.
 */
export function StatusList({ statuses }: { statuses: readonly ProductStatus[] }) {
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-ivory">
      {statuses.map((status) => {
        const tone = TONE[status.tone];
        return (
          <li key={status.key} className={`flex gap-3.5 px-4 py-4 ${tone.row}`}>
            <span
              aria-hidden="true"
              className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${tone.icon}`}
            >
              <ToneIcon tone={status.tone} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <span className="text-[0.95rem] font-semibold">
                  {status.label}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone.pill}`}
                >
                  <span className="sr-only">Status: </span>
                  {status.state}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {status.detail}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
