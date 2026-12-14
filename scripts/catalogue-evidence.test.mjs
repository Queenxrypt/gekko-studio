import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { applyChecks, ASSETS_IN_SCOPE, CANDIDATE_NOTE, CATEGORY_SOURCES_FILE, categoryScreen, exclusionReasons, onchainFacts, renderMarkdown } from "./catalogue-evidence.mjs";

// Synthetic jsonParsed accounts, shaped like real getMultipleAccounts results.
const T22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const mintAccount = (info, owner = T22, type = "mint") => ({ owner, data: { parsed: { type, info } } });
const token = (onchain, issuer = { issuerId: "issuer-x", issuerName: "Issuer X" }) => ({
  tokenId: "t",
  symbol: "tkn",
  name: "Token",
  mint: "Mint1111111111111111111111111111111111111",
  networkCount: 1,
  ...issuer,
  onchain,
});

describe("onchainFacts", () => {
  it("records program, decimals, supply, authorities and extensions", () => {
    const facts = onchainFacts(
      mintAccount({
        decimals: 8,
        isInitialized: true,
        supply: "5",
        mintAuthority: "A",
        freezeAuthority: null,
        extensions: [
          { extension: "scaledUiAmountConfig", state: { multiplier: "1", newMultiplier: "1.5", newMultiplierEffectiveTimestamp: 10 } },
          { extension: "defaultAccountState", state: { accountState: "frozen" } },
        ],
      }),
    );
    expect(facts).toMatchObject({
      exists: true,
      program: "Token-2022",
      accountType: "mint",
      decimals: 8,
      initialized: true,
      supplyNonZero: true,
      mintAuthority: "A",
      freezeAuthority: null,
      extensions: ["scaledUiAmountConfig", "defaultAccountState"],
      defaultAccountState: "frozen",
      scaledUi: { multiplier: "1", newMultiplier: "1.5", newMultiplierEffectiveTimestamp: 10 },
    });
  });

  it("marks a missing account", () => {
    expect(onchainFacts(null)).toEqual({ exists: false });
  });
});

describe("exclusionReasons (the recorded inclusion checks)", () => {
  const ok = onchainFacts(mintAccount({ decimals: 6, isInitialized: true, supply: "1" }));

  it("includes an initialised mint with supply and a named issuer", () => {
    expect(exclusionReasons(token(ok))).toEqual([]);
  });

  it("excludes zero supply, missing accounts, non-mints, other owners, uninitialised mints and missing issuers", () => {
    expect(exclusionReasons(token(onchainFacts(mintAccount({ decimals: 6, isInitialized: true, supply: "0" }))))).toEqual(["Supply is 0."]);
    expect(exclusionReasons(token({ exists: false }))).toEqual(["Mint account not found onchain."]);
    expect(exclusionReasons(token(onchainFacts(mintAccount({ isInitialized: true, supply: "1" }, T22, "account"))))).toContain("Account is not a token mint.");
    expect(exclusionReasons(token(onchainFacts(mintAccount({ isInitialized: true, supply: "1" }, "11111111111111111111111111111111"))))).toContain(
      "Account is not owned by a token program.",
    );
    expect(exclusionReasons(token(onchainFacts(mintAccount({ isInitialized: false, supply: "1" }))))).toContain("Mint is not initialised.");
    expect(exclusionReasons(token(ok, { issuerId: null, issuerName: null }))).toEqual(["CoinGecko returned no issuer."]);
  });

  it("has no minimum number of products or issuers: one token is judged on its own", () => {
    // exclusionReasons takes a single token; nothing about other tokens of the asset is consulted.
    expect(exclusionReasons.length).toBe(1);
  });
});

describe("scope and rendering", () => {
  it("covers the 17 assets of the initial scope, with no pre-IPO or leveraged assets", () => {
    expect(ASSETS_IN_SCOPE).toHaveLength(17);
    expect(new Set(ASSETS_IN_SCOPE).size).toBe(17);
    expect(ASSETS_IN_SCOPE).not.toContain("spacex");
  });

  it("describes the remaining assets as future candidates, not ineligible", () => {
    expect(CANDIDATE_NOTE).toMatch(/535/);
    expect(CANDIDATE_NOTE).toMatch(/234/);
    expect(CANDIDATE_NOTE).toMatch(/not ineligible/);
  });

  it("renders the scope, the limits of the evidence, and each token's status", () => {
    const md = renderMarkdown({
      checkedAt: "2026-12-13T14:19:02.268Z",
      sources: { coingecko: "cg", solana: "rpc", slot: 1 },
      candidateNote: CANDIDATE_NOTE,
      assets: [
        {
          rwaId: "x",
          name: "X",
          assetType: "stock",
          tokens: [
            { ...token(onchainFacts(mintAccount({ decimals: 6, isInitialized: true, supply: "1" }))), included: true, exclusionReasons: [] },
          ],
        },
      ],
    });
    expect(md).toMatch(/not every qualifying asset/);
    expect(md).toMatch(/does not show that the issuer controls the token/);
    expect(md).toMatch(/\| Status \| Included \|/);
    expect(md).toMatch(/1 assets, 1 Solana tokens checked, 1 included, 0 not included/);
  });
});

describe("categoryScreen (inclusion check 3)", () => {
  const SOURCES = {
    sources: {
      dir: { title: "Symbol directory", url: "https://example.test/dir", retrievedOn: "2026-12-13" },
      fund: { title: "Sponsor page", url: "https://example.test/fund", retrievedOn: "2026-12-13", quote: "tracks the Test 100 Index" },
      tracker: { title: "Issuer page", url: "https://example.test/tracker", retrievedOn: "2026-12-13", quote: "TSTx tracks the price of Test Fund" },
      lev: { title: "Sponsor page", url: "https://example.test/lev", retrievedOn: "2026-12-13", quote: "seeks 2x daily" },
      bar: { title: "Metal issuer page", url: "https://example.test/bar", retrievedOn: "2026-12-13", quote: "each token represents one gram of allocated gold" },
    },
    assets: {
      co: { classification: "listed-company-stock", listing: { source: "dir", ticker: "CO", securityName: "Co Inc. - Common Stock", exchange: "Nasdaq", etfFlag: "N", testIssue: "N" }, nameKeywords: ["Co Inc"] },
      fund: {
        classification: "unleveraged-etf",
        listing: { source: "dir", ticker: "TST", securityName: "Test Fund", exchange: "NYSE Arca", etfFlag: "Y", testIssue: "N" },
        fundObjective: { source: "fund", leveragedOrInverse: false },
        nameKeywords: ["Test Fund"],
      },
      lev: {
        classification: "unleveraged-etf",
        listing: { source: "dir", ticker: "LEV", securityName: "Lev Fund", exchange: "NYSE Arca", etfFlag: "Y", testIssue: "N" },
        fundObjective: { source: "lev", leveragedOrInverse: true },
        nameKeywords: ["Lev Fund"],
      },
      metal: { classification: "commodity", basis: "Physical metal.", nameKeywords: ["Metal"] },
    },
    products: {
      "tst-tracker": { source: "tracker", tracks: "Test Fund (TST)" },
      "metal-token": { classification: "physical-gold", source: "bar", unit: "one gram" },
      "metal-unreadable": { classification: null, unresolved: "Issuer site returned 404." },
    },
  };
  const screen = (rwaId, assetType, name, tokenId = "t", sources = SOURCES) => categoryScreen({ rwaId, assetType }, { tokenId, name }, sources);

  it("passes a listed company stock with a source, recording type, name, sources and a reason", () => {
    const r = screen("co", "stock", "Co Inc (Tokenized)");
    expect(r).toMatchObject({ assetType: "stock", tokenName: "Co Inc (Tokenized)", classification: "listed-company-stock", sources: ["dir"], result: "pass" });
    expect(r.reason).toMatch(/not a pre-IPO company token/);
    expect(r.reason).toMatch(/preliminary only/);
  });

  it("passes an ETF only with both a listing source and the sponsor's objective", () => {
    expect(screen("fund", "etf", "Test Fund (Tokenized)")).toMatchObject({ result: "pass", sources: ["dir", "fund"] });
    const noObjective = structuredClone(SOURCES);
    delete noObjective.assets.fund.fundObjective;
    expect(screen("fund", "etf", "Test Fund (Tokenized)", "t", noObjective).result).toBe("unresolved");
  });

  it("excludes an ETF whose sponsor states a leveraged or inverse objective, whatever its name", () => {
    expect(screen("lev", "etf", "Lev Fund (Tokenized)").result).toBe("excluded");
  });

  it("never passes on a clean name alone: no source means unresolved", () => {
    const r = screen("unknown-asset", "stock", "Plain Name Stock");
    expect(r.nameScreen.flaggedTerms).toEqual([]);
    expect(r.result).toBe("unresolved");
    const noListing = structuredClone(SOURCES);
    delete noListing.assets.co.listing;
    expect(screen("co", "stock", "Co Inc (Tokenized)", "t", noListing).result).toBe("unresolved");
    const unknownSourceId = structuredClone(SOURCES);
    unknownSourceId.assets.co.listing.source = "missing";
    expect(screen("co", "stock", "Co Inc (Tokenized)", "t", unknownSourceId).result).toBe("unresolved");
  });

  it("leaves a token unresolved when its name does not identify the underlying, until a product-level source is recorded", () => {
    expect(screen("fund", "etf", "Index Tracker")).toMatchObject({ result: "unresolved", nameScreen: { refersToAsset: false } });
    const r = screen("fund", "etf", "Index Tracker", "tst-tracker");
    expect(r).toMatchObject({ result: "pass", sources: ["dir", "fund", "tracker"] });
    expect(r.reason).toMatch(/TSTx tracks the price of Test Fund/);
  });

  it("leaves names with warning terms unresolved even when the sources pass", () => {
    for (const name of ["Co Inc 2x Daily", "Co Inc Leveraged", "Co Inc Inverse", "Co Inc Pre-IPO", "Co Inc Bear 3X"]) {
      const r = screen("co", "stock", name);
      expect(r.result, name).toBe("unresolved");
      expect(r.nameScreen.flaggedTerms.length, name).toBeGreaterThan(0);
    }
  });

  it("leaves unknown asset types and classifications that contradict CoinGecko unresolved", () => {
    expect(screen("co", "private-company", "Co Inc").result).toBe("unresolved");
    expect(screen("co", "etf", "Co Inc").result).toBe("unresolved");
    expect(screen("metal", "commodity", "Metal Token", "metal-token").result).toBe("pass");
  });

  it("passes a commodity token only on its own issuer source, never on the asset type alone", () => {
    const pass = screen("metal", "commodity", "Metal Token", "metal-token");
    expect(pass).toMatchObject({ result: "pass", sources: ["bar"] });
    expect(pass.reason).toMatch(/one gram of allocated gold/);
    expect(pass.reason).toMatch(/one gram per token/);
    expect(screen("metal", "commodity", "Metal Token", "no-record")).toMatchObject({ result: "unresolved", sources: [] });
    const unreadable = screen("metal", "commodity", "Metal Token", "metal-unreadable");
    expect(unreadable.result).toBe("unresolved");
    expect(unreadable.reason).toBe("Issuer site returned 404.");
    const missingSource = structuredClone(SOURCES);
    delete missingSource.sources.bar;
    expect(screen("metal", "commodity", "Metal Token", "metal-token", missingSource).result).toBe("unresolved");
  });

  it("does not accept a fund-tracker record as a commodity source, or a gold record as a fund tracker", () => {
    expect(screen("metal", "commodity", "Metal Token", "tst-tracker").result).toBe("unresolved");
    expect(screen("fund", "etf", "Index Tracker", "metal-token").result).toBe("unresolved");
  });

  it("applyChecks includes a token only when the onchain checks and the category check both pass", () => {
    const onchain = onchainFacts(mintAccount({ decimals: 6, isInitialized: true, supply: "1" }));
    expect(applyChecks({ rwaId: "co", assetType: "stock" }, token(onchain, undefined), SOURCES)).toMatchObject({ included: false });
    const passing = { ...token(onchain), name: "Co Inc (Tokenized)" };
    expect(applyChecks({ rwaId: "co", assetType: "stock" }, passing, SOURCES)).toMatchObject({ included: true, exclusionReasons: [] });
    const unresolved = { ...token(onchain), name: "Something Else" };
    const r = applyChecks({ rwaId: "co", assetType: "stock" }, unresolved, SOURCES);
    expect(r.included).toBe(false);
    expect(r.exclusionReasons.join(" ")).toMatch(/Category check unresolved/);
  });
});

describe("recorded category sources", () => {
  const sources = JSON.parse(readFileSync(new URL(`../${CATEGORY_SOURCES_FILE}`, import.meta.url), "utf8"));

  it("cover every asset in scope, and every cited source exists with a URL and date", () => {
    expect(Object.keys(sources.assets).sort()).toEqual([...ASSETS_IN_SCOPE].sort());
    const cited = [
      ...Object.values(sources.assets).flatMap((a) => [a.listing?.source, a.fundObjective?.source]),
      ...Object.values(sources.products).map((p) => p.source),
    ].filter(Boolean);
    for (const id of cited) {
      expect(sources.sources[id], id).toBeDefined();
      expect(sources.sources[id].retrievedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(sources.sources[id].url ?? sources.sources[id].urls?.[0]).toMatch(/^https:\/\//);
    }
  });

  it("keep each listing line verbatim, consistent with its parsed fields", () => {
    for (const [id, a] of Object.entries(sources.assets)) {
      if (!a.listing) continue;
      const cols = a.listing.line.split("|");
      expect(cols[0], id).toBe(a.listing.ticker);
      expect(cols[1], id).toBe(a.listing.securityName);
      const etfCol = a.listing.file === "nasdaqlisted.txt" ? cols[6] : cols[4];
      expect(etfCol, id).toBe(a.listing.etfFlag);
    }
  });
});
