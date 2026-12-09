import type { SectionId } from "@/lib/sections";

/** Simple line icons for the five sections. Decorative only. */
const PATHS: Record<SectionId, string> = {
  discover: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4",
  compare: "M4 6h7v14H4zM13 4h7v16h-7z",
  studio: "M12 3v9l7 4M12 3a9 9 0 1 0 9 9",
  trade: "M4 8h13l-3-3M20 16H7l3 3",
  portfolio: "M3 8h18v12H3zM8 8V5h8v3",
};

export function SectionIcon({
  id,
  className,
}: {
  id: SectionId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={PATHS[id]} />
    </svg>
  );
}
