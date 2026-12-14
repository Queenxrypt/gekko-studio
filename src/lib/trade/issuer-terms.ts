/**
 * Issuer terms evidence (the issuer half of purchase check G4,
 * PRODUCT_SPEC.md §10). Curated, version-controlled and deliberately
 * conservative: an entry can only become "verified" after a person has
 * reviewed the issuer's current official documents and recorded them here.
 *
 * Nothing is inferred from names, tickers, metadata, market data or quotes.
 * A verified record still says nothing about one person: that is decided
 * separately (eligibility.ts).
 */

import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import { issuerFacts } from "@/lib/catalogue/issuer-facts";
import type { EligibilityCheck } from "./eligibility";
import { reviewProblem, type Review } from "./evidence";

export type IssuerTermsStatus = "unverified" | "verified";

/** What the documents say about something. "not-stated" never counts as permission. */
export type TermsPosition = "permitted" | "prohibited" | "not-stated";

export interface TermsRestrictions {
  /** True only when the documents' full list of restrictions is recorded here. */
  complete: boolean;
  /** Countries (ISO 3166-1 alpha-2) the issuer excludes. */
  prohibited: readonly string[];
  /** Countries allowed only under an extra condition. */
  conditional: readonly { jurisdiction: string; condition: string }[];
  /** Restrictions on people rather than countries, e.g. sanctioned persons. */
  persons: readonly string[];
}

export interface IssuerTermsRecord {
  status: IssuerTermsStatus;
  /** Identifies the exact terms reviewed, e.g. "2026-07". Eligibility decisions are tied to it. */
  version: string | null;
  /** What research found, in plain language. */
  researchNote: string;
  /** Who read the issuer's material, when and where. Null if nobody has. */
  review: Review | null;
  restrictions: TermsRestrictions;
  /** May people who did not buy from the issuer acquire the token? */
  secondaryMarket: TermsPosition;
  /** May an app like Gekko Studio offer it? */
  thirdPartyOffering: TermsPosition;
  /** What must be checked about each buyer. Differs by issuer, and is never empty for verified terms. */
  requiredChecks: readonly EligibilityCheck[];
  /** What still has to be established. Must be empty before "verified". */
  outstanding: readonly string[];
}

/** Every reason this record cannot count as verified terms. Empty only for a complete, current, human review. */
export function termsProblems(terms: IssuerTermsRecord, nowMs: number, maxAgeDays: number): string[] {
  const out: string[] = [];
  if (terms.status !== "verified") out.push("not marked as verified");
  const review = reviewProblem(terms.review, nowMs, maxAgeDays);
  if (review) out.push(review);
  if (!terms.version) out.push("the terms version is not recorded");
  if (!terms.restrictions.complete) out.push("the list of restrictions is incomplete");
  if (terms.secondaryMarket !== "permitted") out.push("buying on the open market is not confirmed as allowed");
  if (terms.thirdPartyOffering !== "permitted") out.push("offering it through this app is not confirmed as allowed");
  if (terms.requiredChecks.length === 0) out.push("what to check about buyers is not recorded");
  if (terms.outstanding.length > 0) out.push(`${terms.outstanding.length} open question${terms.outstanding.length === 1 ? "" : "s"}`);
  return out;
}

/**
 * Research on each issuer's terms, read December 14, 2026. An automated read
 * of public pages is research, not a review, so every record stays
 * unverified. Countries, people and sources come from issuer-facts.ts, which
 * is also what product details show, so the two cannot drift apart.
 *
 * requiredChecks follow from each issuer's own restrictions. They are a
 * proposal: which checks are legally sufficient needs legal advice.
 */
export const RESEARCHED_ON = "2026-12-14";
const NOT_READ_BY_A_PERSON = "A person has not reviewed the issuer’s full current terms.";
const OFFERING_NOT_STATED = "Whether an app like Gekko Studio may offer this product is not stated.";

interface IssuerResearch {
  version: string | null;
  note: string;
  secondaryMarket: TermsPosition;
  requiredChecks: readonly EligibilityCheck[];
  outstanding: readonly string[];
  /** Pages read in addition to those shown in product details. */
  extraSources?: readonly [title: string, url: string][];
}

const RESEARCH: Readonly<Record<string, IssuerResearch>> = {
  xStocks: {
    version: "base-prospectus-2026-05-08",
    note: "The issuer does not offer its products to US persons, UK clients or residents of a published list of countries. Its selling restrictions also cover the secondary market, where buying counts as making statements about yourself.",
    secondaryMarket: "permitted",
    requiredChecks: ["residence", "us-person", "sanctions"],
    outstanding: [
      "Two prospectus supplements (July and September 2026) and the final terms of each product have not been read.",
      "The prospectus says only tokens the issuer’s tokenizer holds itself can be burned. The Solana token has a delegate that can move or burn any holder’s tokens.",
      "xStocks says distributors must assess their own licensing needs. Whether Gekko Studio would be one needs legal advice.",
    ],
  },
  Ondo: {
    version: null,
    note: "Not available in a published list of countries, and for professional or qualified investors only in others. People who buy on the open market are taken to have stated that they are allowed to hold the token.",
    secondaryMarket: "permitted",
    requiredChecks: ["residence", "us-person", "sanctions"],
    outstanding: ["The exact version of the terms has not been recorded.", "The pages that were read do not describe the freeze and pause powers of the Solana token.", "Ondo’s partners agree not to offer the tokens in prohibited places. Whether that applies to Gekko Studio is not established."],
  },
  Backpack: {
    version: null,
    note: "Not available to customers in the US, the UK, the UAE, Japan or of Backpack EU. The rules for people who buy outside Backpack are not stated.",
    secondaryMarket: "not-stated",
    requiredChecks: ["residence", "sanctions"],
    outstanding: ["The exact version of the terms has not been recorded.", "The rules for buyers outside Backpack are not stated."],
  },
  Securitize: {
    version: null,
    note: "Only wallets the issuer approves can hold the token. Securitize offers it to eligible investors in permitted places, after identity checks.",
    secondaryMarket: "not-stated",
    requiredChecks: ["wallet-allowlist"],
    outstanding: ["The full product terms have not been read."],
  },
  "Paxos Global": {
    version: "2026-12-07",
    note: "Paxos’s PAX Gold terms let it freeze any holder’s tokens, including at its sole discretion. Only verified Paxos customers can redeem. No country list is given.",
    secondaryMarket: "not-stated",
    requiredChecks: ["sanctions"],
    outstanding: ["Excluded countries, and whether secondary buyers are accepted, are not stated.", "The terms do not explicitly cover the Solana token."],
    extraSources: [["Bringing PAXG to Solana", "https://www.paxos.com/blog/bringing-paxg-to-solana"]],
  },
  Tether: {
    version: null,
    note: "XAUt0 represents Tether Gold locked on Ethereum. Tether’s terms exclude several countries and most US persons, and do not mention XAUt0.",
    secondaryMarket: "not-stated",
    requiredChecks: ["residence", "us-person", "sanctions"],
    outstanding: ["Whether an XAUt0 holder has the same rights as a Tether Gold holder is not established.", "Who controls the signers that can create and freeze the Solana token is not stated."],
    extraSources: [["XAUt0 asset page", "https://usdt0.to/assets/xaut"], ["USDT0 terms", "https://usdt0.to/terms"]],
  },
  "MKS PAMP": {
    version: "2026-07",
    note: "Gold Token SA says DGLD is available to anyone on the secondary market, subject to the laws that apply to them. Its terms allow it to freeze addresses and to burn and re-issue tokens.",
    secondaryMarket: "permitted",
    requiredChecks: ["residence", "sanctions"],
    outstanding: [
      "The white paper says DGLD is deployed on Ethereum and Base. It does not cover the Solana token.",
      "The parts of the terms that were read do not mention pausing all transfers or moving tokens from any account. The Solana token has both powers.",
    ],
    extraSources: [["DGLD white paper (24 July 2026)", "https://files.dgld.ch/dgld-white-paper.pdf"]],
  },
  VNX: {
    version: null,
    note: "The issuer says it does not offer VNXAU to the public. No public terms for holders were found.",
    secondaryMarket: "not-stated",
    requiredChecks: ["residence", "sanctions"],
    outstanding: ["Whether the public may buy VNXAU must be clarified with VNX."],
  },
  Matrixdock: {
    version: null,
    note: "The issuer’s terms could not be read.",
    secondaryMarket: "not-stated",
    requiredChecks: ["residence", "sanctions"],
    outstanding: ["The issuer’s terms could not be read.", "The Solana address is not confirmed on an issuer page."],
  },
};

function researched(issuer: string): IssuerTermsRecord {
  const facts = issuerFacts({ issuer });
  const r = RESEARCH[issuer];
  const sources = [...facts.sources.map((s) => [s.title, s.url] as const), ...(facts.mintSource ? [[facts.mintSource.title, facts.mintSource.url] as const] : []), ...(r.extraSources ?? [])];
  return {
    status: "unverified",
    version: r.version,
    researchNote: r.note,
    review: { reviewer: "Project research", reviewerKind: "automated", reviewedOn: RESEARCHED_ON, sources: sources.map(([title, url]) => ({ title, url, retrievedOn: RESEARCHED_ON })) },
    restrictions: {
      complete: false,
      prohibited: facts.notOffered,
      conditional: facts.professionalsOnly.map((jurisdiction) => ({ jurisdiction, condition: "professional or qualified investors only" })),
      persons: facts.people,
    },
    secondaryMarket: r.secondaryMarket,
    thirdPartyOffering: "not-stated",
    requiredChecks: r.requiredChecks,
    outstanding: [NOT_READ_BY_A_PERSON, ...r.outstanding, OFFERING_NOT_STATED],
  };
}

/** Every recorded product has a record, taken from its issuer's research. */
export const ISSUER_TERMS: Readonly<Record<string, IssuerTermsRecord>> = Object.fromEntries(TOKENISED_PRODUCTS.map((p) => [p.id, researched(p.issuer)]));

export function getIssuerTerms(productId: string): IssuerTermsRecord | null {
  return Object.hasOwn(ISSUER_TERMS, productId) ? ISSUER_TERMS[productId] : null;
}
