import { UNDERLYING_ASSETS } from "@/lib/catalogue/catalogue";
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
  { panel: "bg-brand", ink: "text-ivory", accent: "fill-butter", chip: "bg-ivory text-brand" },
  { panel: "bg-ink", ink: "text-ivory", accent: "fill-lavender", chip: "bg-butter text-ink" },
  { panel: "bg-lavender", ink: "text-ink", accent: "fill-brand", chip: "bg-ink text-ivory" },
  { panel: "bg-butter", ink: "text-ink", accent: "fill-brand", chip: "bg-ink text-ivory" },
];

/** Themes cycle through the catalogue order, so any number of assets is supported. */
export function getAssetTheme(assetId: string): AssetTheme {
  const index = UNDERLYING_ASSETS.findIndex((a) => a.id === assetId);
  return THEMES[(index === -1 ? 0 : index) % THEMES.length];
}

export type GraphicKind = "arcs" | "bars";

export function getGraphicKind(category: AssetCategory): GraphicKind {
  return category === "commodities" ? "bars" : "arcs";
}
