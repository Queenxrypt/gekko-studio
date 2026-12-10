/**
 * Issuer terms and user eligibility evidence (purchase check G4,
 * PRODUCT_SPEC.md §10). Curated, version-controlled and deliberately
 * conservative: an entry can only become "verified" after current official
 * issuer documentation has been reviewed and recorded here with its source.
 *
 * Nothing is inferred from names, tickers, metadata, market data or quotes,
 * and no user is assumed eligible from location or nationality.
 */

export type IssuerTermsStatus = "unverified";

export interface IssuerTermsRecord {
  status: IssuerTermsStatus;
  /** What the December 8, 2026 research found, in plain language. */
  researchNote: string;
  reviewedOn: string;
}

const REVIEWED_ON = "2026-12-08";

export const ISSUER_TERMS: Readonly<Record<string, IssuerTermsRecord>> = {
  "apple-xstocks-aaplx": {
    status: "unverified",
    researchNote:
      "xStocks (Backed) publishes restricted-country material. Whether a given user may buy depends on their jurisdiction and the issuer’s current terms, which Gekko Studio has not verified.",
    reviewedOn: REVIEWED_ON,
  },
  "apple-ondo-aaplon": {
    status: "unverified",
    researchNote: "Ondo’s terms need confirmation from authoritative issuer sources before any eligibility decision.",
    reviewedOn: REVIEWED_ON,
  },
  "apple-backpack-aapl": {
    status: "unverified",
    researchNote:
      "Backpack’s documentation refers to eligible users in supported regions. The supported regions and requirements have not been verified.",
    reviewedOn: REVIEWED_ON,
  },
  "apple-securitize-aapl": {
    status: "unverified",
    researchNote: "Securitize eligibility has not been verified.",
    reviewedOn: REVIEWED_ON,
  },
};

export function getIssuerTerms(productId: string): IssuerTermsRecord | null {
  return ISSUER_TERMS[productId] ?? null;
}
