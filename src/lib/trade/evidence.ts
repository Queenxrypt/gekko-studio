/**
 * Evidence behind a purchase approval. Every approval in the purchase policy
 * (policy.ts) and every verified issuer-terms record carries one of these, so
 * it is always visible who decided what, when, and from which sources.
 */

export interface EvidenceSource {
  title: string;
  /** Web page, or "solana:<address>" for an onchain read. */
  url: string;
  /** ISO date (YYYY-MM-DD) the source was read. */
  retrievedOn: string;
}

export interface Review {
  reviewer: string;
  /** Only a human review can support an approval. "automated" records research. */
  reviewerKind: "human" | "automated";
  /** ISO date (YYYY-MM-DD). */
  reviewedOn: string;
  sources: readonly EvidenceSource[];
}

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Why a review cannot support an approval right now, or null when it can. */
export function reviewProblem(review: Review | null, nowMs: number, maxAgeDays: number): string | null {
  if (!review) return "no review is recorded";
  if (review.reviewerKind !== "human" || review.reviewer.trim() === "") return "no person has reviewed it";
  if (review.sources.length === 0) return "the review has no recorded source";
  const at = ISO_DATE.test(review.reviewedOn) ? Date.parse(`${review.reviewedOn}T00:00:00Z`) : NaN;
  if (!Number.isFinite(at)) return "the review has no valid date";
  if (at > nowMs) return "the review is dated in the future";
  if (nowMs - at > maxAgeDays * DAY_MS) return `the review is more than ${maxAgeDays} days old`;
  return null;
}
