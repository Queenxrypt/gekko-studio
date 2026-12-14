import type { TokenisedProduct } from "./types";

/**
 * What each issuer's own documents and the token's onchain settings say, in
 * plain language, for product details. Browser-safe.
 *
 * This is information, not a purchase decision. It was read by research on the
 * date below, not reviewed by a lawyer, and it can change. Anything the
 * documents do not say is listed as unresolved, never guessed.
 *
 * issuer-facts.test.ts checks the powers against the recorded onchain evidence.
 */
export const FACTS_READ_ON = "2026-12-14";

/** Keys match TokenControl.key in lib/trade/controls.ts. */
export type PowerKey =
  | "mint-authority"
  | "freeze-authority"
  | "pausable"
  | "permanent-delegate"
  | "scaled-ui-authority"
  | "transfer-fee"
  | "transfer-hook"
  | "mint-close"
  | "confidential-transfer-fee"
  | "default-frozen";

/** Plain statement of each power. Powers that matter most to a holder come first. */
export const POWER_TEXT: Readonly<Record<PowerKey, string>> = {
  "default-frozen": "New accounts start frozen until the issuer approves them.",
  "permanent-delegate": "Can move or destroy tokens in any wallet.",
  "freeze-authority": "Can freeze the tokens in a wallet, so they can’t be moved.",
  pausable: "Can pause all transfers of the token.",
  "transfer-fee": "Can charge a fee on transfers. It was 0% when last read.",
  "transfer-hook": "Can add extra rules that run on every transfer. None were active when last read.",
  "mint-authority": "Can create more tokens.",
  "scaled-ui-authority": "Can change how many units your tokens show as, for example after a dividend or split.",
  "mint-close": "Can close the token down once none are left.",
  "confidential-transfer-fee": "Can charge a fee on private transfers.",
};

export interface FactSource {
  title: string;
  url: string;
}

export interface IssuerFacts {
  /** Legal issuer named in the documents, when it differs from the brand. */
  legalIssuer: string | null;
  /** What a holder has, as the documents put it. */
  whatYouHold: string;
  /** Countries (ISO 3166-1 alpha-2) the issuer does not offer it to. */
  notOffered: readonly string[];
  /** Countries where only professional or qualified investors may buy. */
  professionalsOnly: readonly string[];
  /**
   * How the issuer describes who it is offered to, when that says more than a
   * country list would. Used instead of the country summary.
   */
  offeredTo: { text: string; source: FactSource | null } | null;
  /** Other restrictions on people, in plain words. */
  people: readonly string[];
  sellingAndRedeeming: string;
  /** Unresolved points and risks particular to this issuer. */
  goodToKnow: readonly string[];
  powers: readonly PowerKey[];
  /** The issuer's own page or API that states the exact Solana address. Null when none was found. */
  mintSource: FactSource | null;
  sources: readonly FactSource[];
}

const EEA = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IS", "IE", "IT", "LV", "LI", "LT", "LU", "MT", "NL", "NO", "PL", "PT", "RO", "SK", "SI", "ES", "SE"] as const;

const XSTOCKS: IssuerFacts = {
  legalIssuer: "Backed Assets (JE) Limited",
  whatYouHold: "A tracker certificate that follows the price of the asset. You don’t own the asset itself.",
  notOffered: [
    "US", "GB", "IR", "KP", "SY",
    "AF", "BY", "CF", "CD", "CU", "ET", "HT", "IQ", "LB", "LY", "ML", "MZ", "MM", "NI", "NG", "PH", "RU", "SO", "SS", "SD", "VE", "YE", "ZW",
  ],
  professionalsOnly: [],
  offeredTo: null,
  people: ["US persons, wherever they live", "People in occupied parts of Ukraine"],
  sellingAndRedeeming: "You can sell it on the open market. Redeeming with the issuer needs identity checks and a minimum of $5,000.",
  goodToKnow: [
    "The issuer’s restrictions also apply when you buy from someone else on the open market.",
    "The issuer’s prospectus says it can only destroy tokens it holds itself. The token’s settings allow more than that.",
    "Gekko Studio has not yet read the prospectus updates from July and September 2026.",
  ],
  powers: ["permanent-delegate", "freeze-authority", "pausable", "transfer-hook", "mint-authority", "scaled-ui-authority"],
  mintSource: { title: "xStocks asset list", url: "https://api.xstocks.fi/api/v2/public/assets" },
  sources: [
    { title: "xStocks legal documents", url: "https://assets.backed.fi/legal-documentation" },
    { title: "xStocks restricted countries", url: "https://assets.backed.fi/legal-documentation/restricted-countries" },
  ],
};

const ONDO: IssuerFacts = {
  legalIssuer: "Ondo Global Markets (BVI) Limited",
  whatYouHold: "Exposure to the value of the asset, including the value of dividends. You don’t own the asset or have a right to receive it.",
  notOffered: ["US", "CA", "AF", "BY", "CU", "IR", "KP", "LY", "MM", "RU", "SO", "SS", "SD", "SY", "VE"],
  professionalsOnly: ["GB", "CH", "SG", "HK", "BR", "MY", ...EEA],
  offeredTo: null,
  people: ["US persons, unless an exemption applies", "People in occupied parts of Ukraine"],
  sellingAndRedeeming: "You can sell it on the open market. Redeeming with the issuer needs identity checks, and someone who bought on the open market may not be able to.",
  goodToKnow: [
    "Buying on the open market counts as telling the issuer that you are allowed to hold it.",
    "The pages Gekko Studio read don’t describe the freeze and pause powers the token has.",
  ],
  powers: ["freeze-authority", "pausable", "transfer-hook", "mint-authority", "scaled-ui-authority"],
  mintSource: { title: "Ondo token addresses", url: "https://docs.ondo.finance/addresses" },
  sources: [
    { title: "Ondo eligibility", url: "https://docs.ondo.finance/ondo-global-markets/eligibility" },
    { title: "Ondo secondary market restrictions", url: "https://docs.ondo.finance/ondo-stocks/secondary-market-restrictions" },
  ],
};

const BACKPACK: IssuerFacts = {
  legalIssuer: null,
  whatYouHold: "A token that can be exchanged for the real share through a Backpack account. Dividends are reinvested, so each token comes to represent slightly more.",
  notOffered: ["US", "GB", "AE", "JP"],
  professionalsOnly: [],
  offeredTo: null,
  people: ["Customers of Backpack EU"],
  sellingAndRedeeming: "You can sell it on the open market. Exchanging it for the real share needs a verified Backpack account.",
  goodToKnow: [
    "Backpack doesn’t say whether its country rules apply to people who buy the token outside Backpack.",
    "The pages Gekko Studio read don’t describe the freeze, pause and move powers the token has.",
  ],
  powers: ["permanent-delegate", "freeze-authority", "pausable", "transfer-hook", "mint-authority", "scaled-ui-authority"],
  mintSource: { title: "Backpack official token directory", url: "https://backpack.exchange/tokenized-stocks/assets" },
  sources: [
    { title: "Backpack eligibility", url: "https://support.backpack.exchange/backpack-securities/eligibility-and-access" },
    { title: "Backpack tokenized securities", url: "https://support.backpack.exchange/backpack-securities/tokenized-securities" },
  ],
};

const SECURITIZE: IssuerFacts = {
  legalIssuer: "Securitize Markets, LLC",
  whatYouHold: "A security entitlement backed one for one by a share, held through Securitize Markets. You aren’t a registered shareholder of the company unless you convert it.",
  notOffered: [],
  professionalsOnly: [],
  offeredTo: {
    text: "Only wallets approved by the issuer can hold it. Securitize offers it to eligible investors in the US, the EU and other permitted places, after identity checks.",
    source: { title: "Securitize Stocks", url: "https://securitize.io/investments/stocks" },
  },
  people: ["Anyone whose wallet the issuer has not approved", "Anyone in a place the issuer doesn’t permit"],
  sellingAndRedeeming: "Only wallets the issuer has approved can hold or move it. Converting it to a registered share is possible only where that is supported.",
  goodToKnow: [
    "The token’s own settings enforce the approval rule: new accounts start frozen until the issuer approves them.",
    "Gekko Studio found no full list of permitted countries.",
    "EU customers hold it through Securitize Europe, under different terms.",
    "The company whose share it tracks has not sponsored or endorsed it.",
  ],
  powers: ["default-frozen", "permanent-delegate", "freeze-authority", "pausable", "mint-authority", "scaled-ui-authority"],
  // In the page's data rather than its visible text. Confirms the address only: holding it still needs an approved wallet.
  mintSource: { title: "Securitize stocks site", url: "https://stocks.securitize.io/" },
  sources: [
    { title: "Securitize Stocks", url: "https://securitize.io/investments/stocks" },
    { title: "Securitize launch announcement", url: "https://investors.securitize.io/news/news-details/2026/Securitize-Launches-Global-Onchain-Trading-of-U-S--Stocks-with-Security-Entitlements/default.aspx" },
  ],
};

const PAXOS: IssuerFacts = {
  legalIssuer: null,
  whatYouHold: "One fine troy ounce of gold per token, held by Paxos in vaults for token holders.",
  notOffered: [],
  professionalsOnly: [],
  offeredTo: null,
  people: [],
  sellingAndRedeeming: "You can sell it on the open market. Only verified Paxos customers can redeem it, and gold bars need at least 430 tokens.",
  goodToKnow: [
    "Paxos says it can freeze tokens at its sole discretion.",
    "Gekko Studio found no list of excluded countries, so who may hold it isn’t fully confirmed.",
  ],
  powers: ["permanent-delegate", "freeze-authority", "transfer-fee", "transfer-hook", "mint-authority", "mint-close", "confidential-transfer-fee"],
  mintSource: { title: "PAX Gold website", url: "https://www.paxg.com" },
  sources: [{ title: "PAX Gold terms", url: "https://paxos.com/terms-and-conditions/pax-gold-terms-conditions" }],
};

const TETHER: IssuerFacts = {
  legalIssuer: "TG Commodities, S.A. de C.V.",
  whatYouHold: "A token standing for Tether Gold, which is locked on Ethereum. Tether Gold represents one troy ounce of gold.",
  notOffered: ["CA", "SG", "CU", "IR", "KP", "SY"],
  professionalsOnly: ["US"],
  offeredTo: null,
  people: ["The government of Venezuela", "People in occupied parts of Ukraine", "Anyone under sanctions"],
  sellingAndRedeeming: "You can sell it on the open market. Only verified Tether customers can redeem Tether Gold, for about 430 tokens per bar.",
  goodToKnow: [
    "Tether’s terms don’t mention this Solana version, so it isn’t confirmed that you would have the same rights as a Tether Gold holder.",
    "Tether’s terms let it freeze or destroy tokens.",
  ],
  powers: ["freeze-authority", "mint-authority"],
  mintSource: { title: "USDT0 on Solana", url: "https://usdt0.to/ecosystem/solana" },
  sources: [{ title: "Tether Gold terms", url: "https://gold.tether.to/legal/termsofservice" }],
};

const DGLD: IssuerFacts = {
  legalIssuer: "Gold Token SA",
  whatYouHold: "Co-ownership of one troy ounce of gold per token, held in a vault for token holders.",
  notOffered: [],
  professionalsOnly: [],
  offeredTo: null,
  people: ["Anyone under sanctions", "Anyone whose own country’s laws don’t allow it"],
  sellingAndRedeeming: "The issuer says anyone may buy on the open market, subject to the laws that apply to them.",
  goodToKnow: [
    "Small orders have been priced poorly: a $100 quote on 14 December 2026 would have cost about 6%.",
    "The issuer’s white paper doesn’t mention the Solana token, and its terms don’t mention pausing transfers.",
  ],
  powers: ["permanent-delegate", "freeze-authority", "pausable", "transfer-fee", "mint-authority"],
  mintSource: { title: "DGLD website", url: "https://www.dgld.ch" },
  sources: [
    { title: "DGLD terms", url: "https://www.dgld.ch/docs/terms" },
    { title: "DGLD questions and answers", url: "https://www.dgld.ch/about-faq" },
  ],
};

const VNX: IssuerFacts = {
  legalIssuer: null,
  whatYouHold: "One gram of gold per token, held in vaults in Liechtenstein and Switzerland. Other gold tokens here represent a troy ounce.",
  notOffered: [],
  professionalsOnly: [],
  offeredTo: {
    text: "The issuer says it does not offer VNXAU to the public, and does not sell, buy or exchange it.",
    source: { title: "VNXAU page", url: "https://vnx.li/vnxau/" },
  },
  people: [],
  sellingAndRedeeming: "Redemption depends on an agreement with the issuer. No public terms for holders were found.",
  goodToKnow: ["The issuer says any rights depend on contracts with it. Gekko Studio is still checking what that means for someone who gets the token elsewhere."],
  powers: ["freeze-authority", "mint-authority"],
  mintSource: { title: "VNXAU transparency page", url: "https://vnx.li/vnxau-transparency.html" },
  sources: [
    { title: "VNXAU page", url: "https://vnx.li/vnxau/" },
    { title: "VNXAU transparency page", url: "https://vnx.li/vnxau-transparency.html" },
  ],
};

const MATRIXDOCK: IssuerFacts = {
  legalIssuer: null,
  whatYouHold: "Not confirmed. The issuer’s terms could not be read.",
  notOffered: [],
  professionalsOnly: [],
  offeredTo: { text: "Not confirmed. The issuer’s terms could not be read.", source: null },
  people: [],
  sellingAndRedeeming: "Not confirmed.",
  goodToKnow: ["Gekko Studio could not confirm this token address on a page from the issuer."],
  powers: ["permanent-delegate", "freeze-authority", "pausable", "transfer-fee", "mint-authority"],
  mintSource: null,
  sources: [],
};

/**
 * Addresses that held each power when the tokens were read (docs/research).
 * If one changes, purchase check G2 stops until a person has looked at it.
 * Backpack and Securitize use a different mint authority for every token, so
 * that one is not recorded for them.
 */
export const KNOWN_AUTHORITIES: Readonly<Record<string, Partial<Record<PowerKey, string>>>> = {
  xStocks: {
    "mint-authority": "7pt9tkctJPK7PPNQJ77GKg8ZffSF6QxoMiCFYHxrtaCj",
    "freeze-authority": "JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs",
    "permanent-delegate": "5aMNNLQJwAEeoemTEMkv5NVjqKwvvefRYCQ5Z67HFvEq",
    pausable: "JDq14BWvqCRFNu1krb12bcRpbGtJZ1FLEakMw6FdxJNs",
  },
  Ondo: {
    "mint-authority": "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
    "freeze-authority": "51QVCuHfL1FeNjd8BDeffCKhCcAYoULnVB3yjNhShiuK",
    pausable: "9foMHsSDq7nMg4WPusSz9eY7tyxyukqborA8GyU5cUxD",
  },
  Backpack: {
    "freeze-authority": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
    "permanent-delegate": "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
    pausable: "2cVYpagTt7ZGc3mmTXBa7fAznUtx5DUu6aCq8uVDaf4a",
  },
  Securitize: {
    "permanent-delegate": "Ui3bQKRdTzNRv21sPuXTgmzuz4dLh3sH3B9Y5sxapSR",
    pausable: "Ui3bQKRdTzNRv21sPuXTgmzuz4dLh3sH3B9Y5sxapSR",
  },
  "Paxos Global": {
    "mint-authority": "vrmi2ELTKnUYZnNMiv6nkZv5SKptA2uu9nFSYrehgj1",
    "freeze-authority": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
    "permanent-delegate": "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk",
  },
  Tether: {
    "mint-authority": "9FJsE8HkoJgxbbydk2R1Gc3hUruNJWwXR6AKYZWWY7Sy",
    "freeze-authority": "9FJsE8HkoJgxbbydk2R1Gc3hUruNJWwXR6AKYZWWY7Sy",
  },
  Matrixdock: {
    "mint-authority": "5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB",
    "freeze-authority": "5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB",
    "permanent-delegate": "5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB",
    pausable: "5aLhp9VnUEKcsdtkfsf2DUgpJfomx7GmYVny24dHUZoB",
  },
  "MKS PAMP": {
    "mint-authority": "6pxf2QMUHRSMyRnso6RyEMgSTkafjA6ptpxFVy3rWzVv",
    "freeze-authority": "43q5VC58Hr5GRGjWVDKKT51k1Sq1QxtyV9KNzJgxieSA",
    "permanent-delegate": "9DmokD97i3bGzoaJsyW1x65krpLHpHVukfeftfrwrCFx",
    pausable: "9CyHHoZikyCRWBpwuU8hvNoCToySyQGSWyKzXssnmRKc",
  },
  VNX: {
    "mint-authority": "9GpoNWNZ8ZLEh8rKKQ358bngFWHmc6nKVcQ9SzCfvRmw",
    "freeze-authority": "9GpoNWNZ8ZLEh8rKKQ358bngFWHmc6nKVcQ9SzCfvRmw",
  },
};

const BY_ISSUER: Readonly<Record<string, IssuerFacts>> = {
  xStocks: XSTOCKS,
  Ondo: ONDO,
  Backpack: BACKPACK,
  Securitize: SECURITIZE,
  "Paxos Global": PAXOS,
  Tether: TETHER,
  "MKS PAMP": DGLD,
  VNX,
  Matrixdock: MATRIXDOCK,
};

/** For an issuer nobody has researched. No address source and no known powers, so the purchase checks cannot pass. */
const UNKNOWN: IssuerFacts = {
  legalIssuer: null,
  whatYouHold: "Not confirmed. Gekko Studio has not researched this issuer.",
  notOffered: [],
  professionalsOnly: [],
  offeredTo: { text: "Not confirmed. Gekko Studio has not researched this issuer.", source: null },
  people: [],
  sellingAndRedeeming: "Not confirmed.",
  goodToKnow: ["Gekko Studio has not researched this issuer."],
  powers: [],
  mintSource: null,
  sources: [],
};

export function hasIssuerFacts(issuer: string): boolean {
  return Object.hasOwn(BY_ISSUER, issuer);
}

/** Every issuer in the catalogue has one product type, so facts are kept per issuer. */
export function issuerFacts(product: Pick<TokenisedProduct, "issuer">): IssuerFacts {
  return hasIssuerFacts(product.issuer) ? BY_ISSUER[product.issuer] : UNKNOWN;
}

const NAMES = new Intl.DisplayNames(["en"], { type: "region" });
/** Fixed names where the standard data differs between environments or reads oddly. */
const NAME_OVERRIDES: Readonly<Record<string, string>> = { US: "the US", GB: "the UK", AE: "the UAE", CD: "DR Congo", MM: "Myanmar", HK: "Hong Kong" };

export function countryName(code: string): string {
  return NAME_OVERRIDES[code] ?? NAMES.of(code) ?? code;
}

function list(items: readonly string[]): string {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export interface WhoCanBuy {
  /** One or two short sentences. */
  summary: string;
  /** The issuer page behind the summary, when the summary is the issuer's own statement. */
  source: FactSource | null;
  /** Every excluded country, or null when none is known. Details always show all of them. */
  fullList: string | null;
  professionals: string | null;
  people: readonly string[];
}

const SHOWN = 5;

/** Who the issuer does and does not offer the product to, in plain words. It is not a decision about the reader. */
export function whoCanBuy(facts: IssuerFacts): WhoCanBuy {
  const { notOffered, professionalsOnly } = facts;
  const eea = EEA.every((c) => professionalsOnly.includes(c));
  const pro = [...professionalsOnly.filter((c) => !eea || !(EEA as readonly string[]).includes(c)).map(countryName), ...(eea ? ["the European Economic Area"] : [])];
  const names = notOffered.map(countryName);
  const more = names.length - SHOWN;
  return {
    summary: facts.offeredTo
      ? facts.offeredTo.text
      : names.length === 0
        ? "Gekko Studio found no list of excluded countries. That doesn’t mean everyone may buy."
        : more > 1
          ? `Not offered to people in ${names.slice(0, SHOWN).join(", ")} and ${more} other places.`
          : `Not offered to people in ${list(names)}.`,
    source: facts.offeredTo?.source ?? null,
    fullList: names.length > 0 ? list([...names].sort((a, b) => a.replace(/^the /, "").localeCompare(b.replace(/^the /, ""), "en"))) : null,
    professionals: pro.length === 0 ? null : `Only professional or qualified investors in ${list(pro)}.`,
    people: facts.people,
  };
}

const MAIN_POWERS: readonly [PowerKey, string][] = [
  ["default-frozen", "block wallets it hasn’t approved"],
  ["freeze-authority", "freeze the tokens in a wallet"],
  ["permanent-delegate", "move or destroy tokens in any wallet"],
  ["pausable", "pause all transfers"],
];

/** The powers that can stop a holder using or keeping their tokens, in one sentence. Null when there are none. */
export function mainPowers(facts: IssuerFacts): string | null {
  const phrases = MAIN_POWERS.filter(([key]) => facts.powers.includes(key)).map(([, text]) => text);
  return phrases.length === 0 ? null : `The issuer can ${list(phrases)}.`;
}
