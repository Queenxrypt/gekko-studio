/**
 * Gekko Studio logo: a spiral mark (a curled gecko tail) with the lowercase
 * "gekko" wordmark and the "STUDIO" descriptor. Decorative SVG only; the
 * accessible name comes from the visible wordmark text.
 */
export function GekkoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <circle cx="24" cy="24" r="23" fill="var(--color-cherry)" />
      {/* Spiral tail, drawn from the outside in */}
      <path
        d="M24 9.5c8 0 14.5 6.5 14.5 14.5S32 38.5 24 38.5 11.5 33 11.5 25.5 16.5 14.5 23 14.5s10 4.5 10 9.5-4 8.5-8.5 8.5-7-3-7-6.5 2.5-5.5 5.5-5.5 4 2 4 4"
        fill="none"
        stroke="var(--color-butter)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Gecko eye at the start of the spiral */}
      <circle cx="24" cy="9.5" r="2.4" fill="var(--color-ink)" />
    </svg>
  );
}

export function GekkoLogo({
  tone = "ink",
  className,
}: {
  tone?: "ink" | "ivory";
  className?: string;
}) {
  const text = tone === "ink" ? "text-ink" : "text-ivory";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <GekkoMark className="size-9 shrink-0" />
      <span className={`flex flex-col leading-none ${text}`}>
        <span className="font-display text-[1.6rem] font-extrabold tracking-[-0.04em]">
          gekko
        </span>
        <span className="mt-0.5 text-[0.6rem] font-semibold tracking-[0.42em]">
          STUDIO
        </span>
      </span>
    </span>
  );
}
