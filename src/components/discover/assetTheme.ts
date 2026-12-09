import type { AssetCategory } from "@/lib/catalogue/types";

/**
 * Presentational colour treatment per asset. Purely decorative: colour never
 * encodes quality, risk or preference.
 */
export interface AssetTheme {
  panel: string;
  ink: string;
  accent: string;
  chip: string;
}

const THEMES: readonly AssetTheme[] = [
  { panel: "bg-cherry", ink: "text-ivory", accent: "fill-butter", chip: "bg-ivory text-cherry" },
  { panel: "bg-ink", ink: "text-ivory", accent: "fill-cherry", chip: "bg-butter text-ink" },
  { panel: "bg-blush", ink: "text-ink", accent: "fill-cherry", chip: "bg-ink text-ivory" },
  { panel: "bg-butter", ink: "text-ink", accent: "fill-cherry", chip: "bg-ink text-ivory" },
];

const ORDER = ["apple", "nvidia", "tesla", "gold"];

export function getAssetTheme(assetId: string): AssetTheme {
  const index = ORDER.indexOf(assetId);
  return THEMES[(index === -1 ? 0 : index) % THEMES.length];
}

export type GraphicKind = "arcs" | "bars";

export function getGraphicKind(category: AssetCategory): GraphicKind {
  return category === "commodities" ? "bars" : "arcs";
}
