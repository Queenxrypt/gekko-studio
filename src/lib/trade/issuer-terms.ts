/**
 * Issuer terms and user eligibility evidence (purchase check G4,
 * PRODUCT_SPEC.md §10). Curated, version-controlled and deliberately
 * conservative: an entry can only become "verified" after current official
 * issuer documentation has been reviewed and recorded here with its source.
 *
 * Nothing is inferred from names, tickers, metadata, market data or quotes,
 * and no user is assumed eligible from location or nationality.
 */

import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";

export type IssuerTermsStatus = "unverified";

export interface IssuerTermsRecord {
  status: IssuerTermsStatus;
  /** What research found, in plain language. */
  researchNote: string;
  /** When issuer material was last looked at, or null if it has not been reviewed. */
  reviewedOn: string | null;
}

const REVIEWED_ON = "2026-12-08";

/** Issuer material reviewed for the four Apple products in the December 8, 2026 research. */
const REVIEWED: Readonly<Record<string, IssuerTermsRecord>> = {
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

/**
 * Every catalogue product has a record. Products without reviewed issuer
 * material are recorded as unverified and not reviewed: being in the
 * catalogue (CoinGecko match, onchain token) says nothing about issuer terms.
 */
export const ISSUER_TERMS: Readonly<Record<string, IssuerTermsRecord>> = Object.fromEntries(
  TOKENISED_PRODUCTS.map((p) => [
    p.id,
    REVIEWED[p.id] ?? {
      status: "unverified",
      researchNote: `${p.issuer}’s terms for this product have not been reviewed by Gekko Studio. Whether a given user may buy depends on the issuer’s current terms and the user’s jurisdiction.`,
      reviewedOn: null,
    },
  ]),
);

export function getIssuerTerms(productId: string): IssuerTermsRecord | null {
  return ISSUER_TERMS[productId] ?? null;
}
