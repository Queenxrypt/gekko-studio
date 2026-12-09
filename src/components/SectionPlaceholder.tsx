import type { ReactNode } from "react";
import { PageFrame } from "@/components/shell/PageFrame";
import { getSection, type SectionId } from "@/lib/sections";

/**
 * Placeholder for a section that has not been built yet.
 * Shows only the section's agreed purpose and an explicit "not yet available"
 * status. It must never show data, prices or investment figures.
 */
export function SectionPlaceholder({
  id,
  children,
}: {
  id: SectionId;
  children?: ReactNode;
}) {
  const section = getSection(id);
  return (
    <PageFrame>
      <header className="relative overflow-hidden rounded-[2.25rem] bg-stone px-6 py-10 sm:px-10">
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-16 size-56 rounded-full bg-blush"
        />
        <div
          aria-hidden="true"
          className="absolute -right-4 -bottom-20 size-40 rounded-full bg-butter"
        />
        <div className="relative">
          <h1 className="font-display text-5xl font-extrabold tracking-[-0.045em] sm:text-7xl">
            {section.name}
          </h1>
          <p className="mt-3 max-w-[48ch] text-lg">{section.purpose}</p>
          <p
            role="status"
            className="mt-6 inline-block rounded-full bg-ink px-4 py-2 text-sm font-semibold text-ivory"
          >
            Not yet available. This section has not been built.
          </p>
        </div>
      </header>
      {children}
    </PageFrame>
  );
}
