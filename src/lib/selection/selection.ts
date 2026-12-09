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
