import type { ReactNode } from "react";
import { FULL_BP } from "@/lib/studio/units";

export const LINK = "font-semibold text-brand underline underline-offset-2 hover:text-brand-hover hover:decoration-2";
export const PANEL = "rounded-[var(--radius-card)] border-2 border-dashed border-ink/20 bg-stone px-6 py-8";
export const CARD = "rounded-[var(--radius-card)] border border-line bg-stone";
export const SECTION_TITLE = "font-display text-2xl font-bold tracking-tight sm:text-3xl";
export const BUTTON =
  "rounded-full border-2 border-ink px-3.5 py-1.5 text-xs font-semibold hover:bg-butter disabled:cursor-not-allowed disabled:border-ink/25 disabled:text-ink/40 disabled:hover:bg-transparent";
export const BUTTON_SOLID =
  "rounded-full border-2 border-ink bg-ink px-3.5 py-1.5 text-xs font-semibold text-ivory hover:border-brand-hover hover:bg-brand-hover";

/**
 * One-hue share bar: brand fill on a lavender track
 * (identity is always carried by the text beside it, never by colour).
 * Widths above 100% are clipped; the figure beside the bar stays exact.
 */
export function ShareBar({ bp, size = "md", muted = false }: { bp: number; size?: "sm" | "md"; muted?: boolean }) {
  const width = Math.min(100, Math.max(0, (bp / FULL_BP) * 100));
  return (
    <span
      aria-hidden="true"
      className={`block w-full overflow-hidden rounded-full bg-lavender/60 ${size === "sm" ? "h-1.5" : "h-2.5"}`}
    >
      {bp > 0 ? (
        <span
          className={`block h-full rounded-full ${muted ? "bg-ink-muted" : "bg-brand"}`}
          style={{ width: `${width}%`, minWidth: "4px" }}
        />
      ) : null}
    </span>
  );
}

/** A row of mutually exclusive buttons (aria-pressed), e.g. a dimension switch. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={`rounded-full border-2 px-3 py-1 text-xs font-semibold ${
              on ? "border-ink bg-ink text-ivory" : "border-ink/20 hover:border-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Note({ children, tone = "butter" }: { children: ReactNode; tone?: "butter" | "lavender" }) {
  return (
    <p className={`rounded-2xl px-5 py-4 text-sm leading-relaxed ${tone === "butter" ? "bg-butter" : "bg-lavender/50"}`}>
      {children}
    </p>
  );
}
