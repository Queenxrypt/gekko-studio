import type { CheckId, GateResult } from "./gate";

/**
 * Plain-language version of a purchase gate result, for beginners. It only
 * describes the result it is given: it decides nothing, and the six checks
 * with their own reasons stay on the page.
 */
export interface PlainSummary {
  /** Checks that failed. */
  problems: string[];
  /** Checks that could not be confirmed. */
  unconfirmed: string[];
}

const TEXT: Record<CheckId, { fail: string; unresolved: string }> = {
  G1: {
    fail: "CoinGecko’s data does not match the token address on record here.",
    unresolved: "That this token’s address has been fully reviewed.",
  },
  G2: {
    fail: "This token’s settings could stop you from receiving, using or moving it.",
    unresolved: "What controls the issuer has over this token, such as freezing it.",
  },
  G3: {
    fail: "This token, or your account for it, is not usable right now.",
    unresolved: "The token’s current state and whether your wallet could use it.",
  },
  G4: {
    fail: "The issuer’s terms or your eligibility do not allow a purchase.",
    unresolved: "The issuer’s current terms, and whether you are allowed to buy.",
  },
  G5: {
    fail: "There is too little trading in this token.",
    unresolved: "Whether there is enough trading in this token.",
  },
  G6: {
    fail: "The latest quote is not good enough to use.",
    unresolved: "Whether a live quote for your amount is good enough to use.",
  },
};

/** Null only when the gate allows the purchase. Issuer terms come first when unconfirmed. */
export function summariseGate(gate: GateResult): PlainSummary | null {
  if (gate.purchaseAllowed) return null;
  const pick = (outcome: "fail" | "unresolved") =>
    gate.blockers
      .filter((c) => c.outcome === outcome)
      .sort((a, b) => Number(b.id === "G4") - Number(a.id === "G4"))
      .map((c) => TEXT[c.id][outcome]);
  return { problems: pick("fail"), unconfirmed: pick("unresolved") };
}
