/**
 * Products the user has added to Compare or Studio.
 * Pure functions only; browser storage lives in useSelection.ts.
 * Stored in this browser only (PRODUCT_SPEC.md §6.4 allows local browser
 * persistence for MVP drafts). Holds product ids, never prices or amounts.
 */

export type SelectionList = "compare" | "studio";

export interface Selection {
  readonly compare: readonly string[];
  readonly studio: readonly string[];
}

export const EMPTY_SELECTION: Selection = Object.freeze({
  compare: Object.freeze([]) as readonly string[],
  studio: Object.freeze([]) as readonly string[],
});

function cleanList(value: unknown, known: ReadonlySet<string>): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item === "string" && known.has(item)) seen.add(item);
  }
  return [...seen];
}

/**
 * Parse stored JSON defensively. Unknown ids, duplicates and malformed data
 * are dropped, so stale storage can never surface a product that no longer
 * exists in the catalogue.
 */
export function parseSelection(
  raw: string | null,
  known: ReadonlySet<string>,
): Selection {
  if (!raw) return EMPTY_SELECTION;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_SELECTION;
  }
  if (typeof data !== "object" || data === null) return EMPTY_SELECTION;
  const record = data as Record<string, unknown>;
  return {
    compare: cleanList(record.compare, known),
    studio: cleanList(record.studio, known),
  };
}

export function isSelected(
  selection: Selection,
  list: SelectionList,
  productId: string,
): boolean {
  return selection[list].includes(productId);
}

export function toggleSelection(
  selection: Selection,
  list: SelectionList,
  productId: string,
): Selection {
  const current = selection[list];
  const next = current.includes(productId)
    ? current.filter((id) => id !== productId)
    : [...current, productId];
  return { ...selection, [list]: next };
}

export function removeFromSelection(
  selection: Selection,
  list: SelectionList,
  productId: string,
): Selection {
  return {
    ...selection,
    [list]: selection[list].filter((id) => id !== productId),
  };
}

/** Products of the same underlying asset that can be compared at once. */
export const COMPARE_LIMIT_PER_ASSET = 4;

export type AddToCompareOutcome = "added" | "already-added" | "limit-reached" | "unknown-product";

/**
 * Add a product to Compare. Comparisons are per underlying asset: the one
 * `compare` list holds every asset's picks, and the limit applies to
 * products of the same asset, so adding or removing products for one asset
 * never changes another asset's picks.
 *
 * @param assetIdOf resolves a product ID to its underlying asset ID
 */
export function addToCompare(
  selection: Selection,
  productId: string,
  assetIdOf: (productId: string) => string | undefined,
): { selection: Selection; outcome: AddToCompareOutcome } {
  const assetId = assetIdOf(productId);
  if (!assetId) return { selection, outcome: "unknown-product" };
  if (selection.compare.includes(productId)) return { selection, outcome: "already-added" };
  if (compareIdsForAsset(selection, assetId, assetIdOf).length >= COMPARE_LIMIT_PER_ASSET) {
    return { selection, outcome: "limit-reached" };
  }
  return { selection: { ...selection, compare: [...selection.compare, productId] }, outcome: "added" };
}

/** The Compare picks for one asset, in the order they were added. */
export function compareIdsForAsset(
  selection: Selection,
  assetId: string,
  assetIdOf: (productId: string) => string | undefined,
): string[] {
  return selection.compare.filter((id) => assetIdOf(id) === assetId);
}

/** Stored IDs (Compare or Studio) that are no longer in the catalogue. */
export function countUnknownIds(raw: string | null, known: ReadonlySet<string>): number {
  if (!raw) return 0;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return 0;
    const record = data as Record<string, unknown>;
    const ids = new Set<string>();
    for (const list of [record.compare, record.studio]) {
      if (Array.isArray(list)) for (const id of list) if (typeof id === "string" && !known.has(id)) ids.add(id);
    }
    return ids.size;
  } catch {
    return 0;
  }
}
