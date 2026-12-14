import type { BlockCause, GateResult } from "./gate";

/**
 * The one message a shopper sees about buying, taken from a gate result. It
 * decides nothing. When several things are in the way it names the one that
 * matters most: a rule of the product or a restriction on the person comes
 * before anything Gekko Studio has not built, which comes before problems
 * that may clear by themselves.
 */
export interface BuyStatus {
  kind: "ready" | BlockCause;
  title: string;
  detail: string | null;
}

export const NOT_AVAILABLE_YET = "Buying isn’t available in Gekko yet.";

const DETAIL: Record<BlockCause, string | null> = {
  product: "This is a rule or condition of the product itself, not a problem with your wallet.",
  eligibility: null,
  gekko: "You can still compare products, see live prices and plan. This is a limit of Gekko Studio, not a problem with the product.",
  order: "Try a different amount, or get a new price.",
  temporary: "This is usually temporary.",
  input: null,
};

const PRIORITY: readonly BlockCause[] = ["product", "eligibility", "gekko", "order", "temporary", "input"];

export function buyStatus(gate: GateResult): BuyStatus {
  if (gate.purchaseAllowed) return { kind: "ready", title: "Ready to review", detail: "Nothing is bought until you approve it in your wallet." };
  for (const cause of PRIORITY) {
    // The release switch belongs to Gekko Studio, so it ranks with its other limits.
    if (cause === "gekko" && !gate.released) return { kind: "gekko", title: NOT_AVAILABLE_YET, detail: DETAIL.gekko };
    const matching = gate.blockers.filter((c) => c.cause === cause);
    const found = matching.find((c) => c.outcome === "fail") ?? matching[0];
    if (found) return cause === "gekko" ? { kind: cause, title: NOT_AVAILABLE_YET, detail: found.summary } : { kind: cause, title: found.summary, detail: DETAIL[cause] };
  }
  return { kind: "gekko", title: NOT_AVAILABLE_YET, detail: DETAIL.gekko };
}
