/**
 * Concentration views for a Studio plan, and the comparison of two
 * scenarios. Pure and asset-agnostic: groupings use only the catalogue facts
 * passed in (product, underlying asset, issuer, category). Nothing is scored
 * or ranked; groups keep the order products were added in.
 */

import type { Plan } from "./allocation";

/** Catalogue facts about a product, as recorded (never inferred). */
export interface ProductFacts {
  readonly productId: string;
  /** Product symbol, e.g. "AAPLx". */
  readonly symbol: string;
  readonly issuer: string;
  readonly assetId: string;
  readonly assetName: string;
  readonly categoryId: string;
  readonly categoryLabel: string;
}

export type Dimension = "product" | "asset" | "issuer" | "category";

export const DIMENSION_LABELS: Record<Dimension, string> = {
  product: "Product",
  asset: "Underlying asset",
  issuer: "Issuer",
  category: "Category",
};

export interface Group {
  readonly key: string;
  readonly label: string;
  /** Secondary text, e.g. a product's issuer and underlying asset. */
  readonly detail: string | null;
  readonly bp: number;
  readonly cents: bigint | null;
  readonly productIds: readonly string[];
}

function keyFor(facts: ProductFacts, dimension: Dimension): { key: string; label: string; detail: string | null } {
  switch (dimension) {
    case "product":
      return { key: facts.productId, label: facts.symbol, detail: `${facts.issuer} · ${facts.assetName}` };
    case "asset":
      return { key: facts.assetId, label: facts.assetName, detail: null };
    case "issuer":
      return { key: facts.issuer, label: facts.issuer, detail: null };
    case "category":
      return { key: facts.categoryId, label: facts.categoryLabel, detail: null };
  }
}

/**
 * Sum a plan's shares and amounts by dimension. Products with no catalogue
 * facts are skipped (the caller reports them), never guessed.
 */
export function groupPlan(plan: Plan, dimension: Dimension, facts: ReadonlyMap<string, ProductFacts>): Group[] {
  const groups = new Map<string, { label: string; detail: string | null; bp: number; cents: bigint | null; productIds: string[] }>();
  for (const line of plan.lines) {
    const f = facts.get(line.productId);
    if (!f) continue;
    const { key, label, detail } = keyFor(f, dimension);
    const group = groups.get(key) ?? { label, detail, bp: 0, cents: line.cents === null ? null : BigInt(0), productIds: [] };
    group.bp += line.bp;
    group.cents = group.cents === null || line.cents === null ? null : group.cents + line.cents;
    group.productIds.push(line.productId);
    groups.set(key, group);
  }
  return [...groups].map(([key, g]) => ({ key, ...g }));
}

/**
 * The group(s) holding the largest share, for a plain-language concentration
 * summary. Returns every group tied at the top; empty when nothing is
 * allocated. This describes the user's own plan; it does not rate products.
 */
export function largestGroups(groups: readonly Group[]): Group[] {
  const max = Math.max(0, ...groups.map((g) => g.bp));
  if (max === 0) return [];
  return groups.filter((g) => g.bp === max);
}

export interface ComparisonRow {
  readonly key: string;
  readonly label: string;
  readonly detail: string | null;
  /** null = not part of that scenario (different from included at 0%). */
  readonly a: { bp: number; cents: bigint | null } | null;
  readonly b: { bp: number; cents: bigint | null } | null;
  /** B minus A in basis points, treating "not part of" as 0%. */
  readonly deltaBp: number;
}

/**
 * Line up two scenarios by dimension. Rows are the union of both scenarios'
 * groups: scenario A's order first, then groups only B has.
 */
export function compareScenarios(
  a: Plan,
  b: Plan,
  dimension: Dimension,
  facts: ReadonlyMap<string, ProductFacts>,
): ComparisonRow[] {
  const ga = groupPlan(a, dimension, facts);
  const gb = groupPlan(b, dimension, facts);
  const byKeyB = new Map(gb.map((g) => [g.key, g]));
  const rows: ComparisonRow[] = [];
  const seen = new Set<string>();
  for (const g of [...ga, ...gb]) {
    if (seen.has(g.key)) continue;
    seen.add(g.key);
    const inA = ga.find((x) => x.key === g.key) ?? null;
    const inB = byKeyB.get(g.key) ?? null;
    rows.push({
      key: g.key,
      label: g.label,
      detail: g.detail,
      a: inA ? { bp: inA.bp, cents: inA.cents } : null,
      b: inB ? { bp: inB.bp, cents: inB.cents } : null,
      deltaBp: (inB?.bp ?? 0) - (inA?.bp ?? 0),
    });
  }
  return rows;
}

/**
 * Every group key for a dimension, in the order its first product was added
 * to Studio. Used to give each group a stable visual slot, so a group keeps
 * its colour and number across scenarios and when other products are left
 * out or set to 0% (colour follows the item, never its size).
 */
export function groupKeysInOrder(
  productIds: readonly string[],
  dimension: Dimension,
  facts: ReadonlyMap<string, ProductFacts>,
): string[] {
  const keys: string[] = [];
  for (const id of productIds) {
    const f = facts.get(id);
    if (!f) continue;
    const { key } = keyFor(f, dimension);
    if (!keys.includes(key)) keys.push(key);
  }
  return keys;
}
