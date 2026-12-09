/**
 * The five primary sections of Gekko Studio (PRODUCT_SPEC.md §4).
 * Names and responsibilities must stay consistent across navigation,
 * documentation and implementation.
 */
export type SectionId = "discover" | "compare" | "studio" | "trade" | "portfolio";

export interface Section {
  id: SectionId;
  name: string;
  href: `/${SectionId}`;
  purpose: string;
}

export const SECTIONS: readonly Section[] = [
  {
    id: "discover",
    name: "Discover",
    href: "/discover",
    purpose: "Explore underlying assets and their tokenised products.",
  },
  {
    id: "compare",
    name: "Compare",
    href: "/compare",
    purpose: "Compare products and issuers associated with an underlying asset.",
  },
  {
    id: "studio",
    name: "Studio",
    href: "/studio",
    purpose: "Create and experiment with portfolio allocations and scenarios.",
  },
  {
    id: "trade",
    name: "Trade",
    href: "/trade",
    purpose:
      "Review and, where permitted and supported, acquire an individual tokenised product.",
  },
  {
    id: "portfolio",
    name: "Portfolio",
    href: "/portfolio",
    purpose: "View actual holdings from a connected Solana wallet.",
  },
] as const;

export function getSection(id: SectionId): Section {
  const section = SECTIONS.find((s) => s.id === id);
  if (!section) {
    throw new Error(`Unknown section: ${id}`);
  }
  return section;
}
