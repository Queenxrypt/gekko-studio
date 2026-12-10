/**
 * The Studio draft saved in this browser: the hypothetical portfolio value,
 * two scenarios and which one is being edited. Pure parsing and updating;
 * browser storage lives in useStudioDraft.ts.
 *
 * Which products are in Studio is NOT stored here. That stays in the shared
 * selection (`selection.studio`), which Discover and Compare add to. Each
 * scenario is reconciled with it whenever the draft is read.
 */

import {
  EMPTY_SCENARIO,
  reconcileScenario,
  totalBp,
  type AllocationEntry,
  type AllocationMode,
  type Scenario,
} from "./allocation";
import { FULL_BP } from "./units";

export type ScenarioId = "a" | "b";

export const SCENARIO_IDS: readonly ScenarioId[] = ["a", "b"];

export const SCENARIO_NAMES: Record<ScenarioId, string> = {
  a: "Scenario A",
  b: "Scenario B",
};

export function otherScenario(id: ScenarioId): ScenarioId {
  return id === "a" ? "b" : "a";
}

export interface StudioDraft {
  /** The portfolio value exactly as typed, so an invalid entry is kept and explained. */
  readonly valueInput: string;
  readonly active: ScenarioId;
  readonly scenarios: Readonly<Record<ScenarioId, Scenario>>;
}

/** Starting value shown before the user types one. Hypothetical, in US dollars. */
export const DEFAULT_VALUE_INPUT = "1,000";

export const DEFAULT_DRAFT: StudioDraft = Object.freeze({
  valueInput: DEFAULT_VALUE_INPUT,
  active: "a",
  scenarios: Object.freeze({ a: EMPTY_SCENARIO, b: EMPTY_SCENARIO }),
});

const MAX_VALUE_INPUT_LENGTH = 40;

function parseEntries(value: unknown, known: ReadonlySet<string>): AllocationEntry[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const entries: AllocationEntry[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const { productId, bp } = item as Record<string, unknown>;
    if (typeof productId !== "string" || !known.has(productId) || seen.has(productId)) continue;
    if (typeof bp !== "number" || !Number.isInteger(bp) || bp < 0 || bp > FULL_BP) continue;
    seen.add(productId);
    entries.push({ productId, bp });
  }
  return entries;
}

function parseIds(value: unknown, known: ReadonlySet<string>): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && known.has(id)))];
}

function parseScenario(value: unknown, known: ReadonlySet<string>): Scenario {
  if (typeof value !== "object" || value === null) return EMPTY_SCENARIO;
  const record = value as Record<string, unknown>;
  const entries = parseEntries(record.entries, known);
  const included = new Set(entries.map((e) => e.productId));
  const excluded = parseIds(record.excluded, known).filter((id) => !included.has(id));
  let mode: AllocationMode = record.mode === "manual" ? "manual" : "proportional";
  // Proportional editing keeps a 100% total. Saved data that does not total
  // 100% is opened in manual mode so no share is changed without the user.
  if (mode === "proportional" && entries.length > 0 && totalBp(entries) !== FULL_BP) mode = "manual";
  return { mode, entries, excluded };
}

/**
 * Parse the stored draft defensively. Malformed data falls back to the
 * default; unknown product IDs, duplicates and out-of-range shares are
 * dropped. A saved total above 100% is kept (and shown as invalid) rather
 * than silently rescaled.
 */
export function parseStudioDraft(raw: string | null, known: ReadonlySet<string>): StudioDraft {
  if (!raw) return DEFAULT_DRAFT;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_DRAFT;
  }
  if (typeof data !== "object" || data === null || (data as Record<string, unknown>).v !== 1) return DEFAULT_DRAFT;
  const record = data as Record<string, unknown>;
  const scenarios = (typeof record.scenarios === "object" && record.scenarios !== null
    ? record.scenarios
    : {}) as Record<string, unknown>;
  return {
    valueInput:
      typeof record.valueInput === "string" && record.valueInput.length <= MAX_VALUE_INPUT_LENGTH
        ? record.valueInput
        : DEFAULT_VALUE_INPUT,
    active: record.active === "b" ? "b" : "a",
    scenarios: { a: parseScenario(scenarios.a, known), b: parseScenario(scenarios.b, known) },
  };
}

export function serializeStudioDraft(draft: StudioDraft): string {
  return JSON.stringify({
    v: 1,
    valueInput: draft.valueInput,
    active: draft.active,
    scenarios: draft.scenarios,
  });
}

/** Both scenarios brought in line with the products currently in Studio. */
export function reconcileDraft(draft: StudioDraft, studioIds: readonly string[]): StudioDraft {
  const a = reconcileScenario(draft.scenarios.a, studioIds);
  const b = reconcileScenario(draft.scenarios.b, studioIds);
  if (a === draft.scenarios.a && b === draft.scenarios.b) return draft;
  return { ...draft, scenarios: { a, b } };
}

export function updateScenario(draft: StudioDraft, id: ScenarioId, scenario: Scenario): StudioDraft {
  return { ...draft, scenarios: { ...draft.scenarios, [id]: scenario } };
}

/** Replace one scenario with a copy of the other. */
export function copyScenario(draft: StudioDraft, from: ScenarioId, to: ScenarioId): StudioDraft {
  if (from === to) return draft;
  const source = draft.scenarios[from];
  return updateScenario(draft, to, {
    mode: source.mode,
    entries: source.entries.map((e) => ({ ...e })),
    excluded: [...source.excluded],
  });
}
