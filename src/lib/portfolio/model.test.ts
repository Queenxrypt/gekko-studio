import { describe, expect, it } from "vitest";
import type { MarketView, ProductLiveContext } from "@/lib/catalogue/live-types";
import type { CoinMarket } from "@/lib/coingecko/validate";
import type { OwnedMint } from "@/lib/solana/parse";
import { parseTokenStates } from "@/lib/trade/token-state";
import {
  basePrice,
  buildPortfolio,
  identifyMint,
  priceText,
  productPrice,
  valueInCents,
  type BaseMarket,
  type PortfolioInputs,
} from "./model";
import { CAPTURED_EMPTY_OWNER, RPC_MINTS_WITH_CLOCK } from "./test-fixtures";

const AAPLX = "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp";
const AAPLON = "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo";
const BACKPACK = "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8";
const SECURITIZE = "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const WSOL = "So11111111111111111111111111111111111111112";
const UNKNOWN = "9wFFyRfZBsuAha4YcuxcXLKwMxJR43S7fPfQLusDBzvT";
const FETCHED = "2026-12-10T12:00:00.000Z";
const RECENT = "2026-12-10T11:59:00.000Z";

// Real mint states (captured, one Clock) for the six recognised mints.
const STATES = parseTokenStates([AAPLX, AAPLON, BACKPACK, SECURITIZE, USDC, WSOL], RPC_MINTS_WITH_CLOCK, FETCHED);

const market = (price: number, lastUpdated: string | null = RECENT): MarketView => ({
  currentPrice: price,
  priceChangePercentage24h: 1.5,
  marketCap: null,
  totalVolume: null,
  high24h: null,
  low24h: null,
  lastUpdated,
  providerStale: false,
});
const matched = (productId: string, tokenId: string) => ({
  productId,
  check: { status: "matched" as const, tokenId, tokenName: tokenId, issuerId: "x", issuerName: "x", networkCount: 1 },
  marketNote: null,
});
const liveCtx = (productId: string, price: number, lastUpdated: string | null = RECENT): ProductLiveContext => ({
  state: "live",
  fetchedAt: FETCHED,
  view: { ...matched(productId, "t"), market: market(price, lastUpdated) },
});
const coin = (id: string, price: number, lastUpdated = RECENT): CoinMarket => ({
  id,
  symbol: id,
  name: id,
  currentPrice: price,
  marketCap: null,
  totalVolume: null,
  high24h: null,
  low24h: null,
  priceChangePercentage24h: 0.2,
  lastUpdated,
});
const LIVE_BASE: { sol: BaseMarket; usdc: BaseMarket } = {
  sol: { state: "live", market: coin("solana", 150.25), fetchedAt: FETCHED },
  usdc: { state: "live", market: coin("usd-coin", 0.9998), fetchedAt: FETCHED },
};
const owned = (mint: string, totalRaw: string, decimals: number): OwnedMint => ({ mint, totalRaw, decimals, accounts: 1, frozen: false });

function inputs(over: Partial<PortfolioInputs> = {}): PortfolioInputs {
  return {
    owner: CAPTURED_EMPTY_OWNER,
    readAt: FETCHED,
    sol: { ok: true, value: "0" },
    token: { ok: true, value: [] },
    token2022: { ok: true, value: [] },
    mints: { ok: true, value: { states: STATES, slot: 479797969 } },
    products: new Map(),
    baseMarkets: LIVE_BASE,
    ...over,
  };
}

describe("exact valuation", () => {
  it("multiplies exact decimals and rounds half up to the cent", () => {
    expect(valueInCents("1.0038023", "250.12")).toBe(BigInt(25107)); // 251.071031... -> $251.07
    expect(valueInCents("0.005", "1")).toBe(BigInt(1)); // half a cent rounds up
    expect(valueInCents("0.004999", "1")).toBe(BigInt(0));
    expect(valueInCents("123456789.123456789", "0.1")).toBe(BigInt(1234567891)); // no float drift
    expect(valueInCents("0", "999")).toBe(BigInt(0));
  });

  it("turns provider numbers into exact decimal text, including exponent form", () => {
    expect(priceText(250.12)).toBe("250.12");
    expect(priceText(1e-7)).toBe("1e-7");
    expect(valueInCents("10000000", priceText(1e-7)!)).toBe(BigInt(100)); // $1.00
    expect(priceText(Number.NaN)).toBeNull();
    expect(priceText(-1)).toBeNull();
  });
});

describe("identity by exact mint only", () => {
  it("recognises catalogue products, SOL, wrapped SOL and USDC by mint", () => {
    expect(identifyMint(AAPLX)).toMatchObject({ kind: "product", productId: "apple-xstocks-aaplx", assetName: "Apple", categoryLabel: "Stocks" });
    expect(identifyMint(USDC)).toEqual({ kind: "usdc" });
    expect(identifyMint(WSOL)).toEqual({ kind: "wrapped-sol" });
  });

  it("recognises products of every catalogue asset, including original SPL Token products", () => {
    expect(identifyMint("Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh")).toMatchObject({
      kind: "product",
      productId: "nvidia-xstocks-nvdax",
      assetName: "NVIDIA",
      issuer: "xStocks",
      categoryLabel: "Stocks",
    });
    expect(identifyMint("AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P")).toMatchObject({
      kind: "product",
      productId: "gold-tether-xaut0",
      assetName: "Gold",
      issuer: "Tether",
      categoryLabel: "Commodities",
    });
    expect(identifyMint("XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W")).toMatchObject({ kind: "product", categoryLabel: "ETFs" });
  });

  it("does not recognise the excluded Backpack CRCL mint", () => {
    expect(identifyMint("CRCL4kkDNmBCRjfrKJGqSnx7UsboEnjFpTTEvs5KmNmi")).toEqual({ kind: "unrecognised" });
  });

  it("treats any other mint as unrecognised, whatever it might be called", () => {
    expect(identifyMint(UNKNOWN)).toEqual({ kind: "unrecognised" });
    expect(identifyMint(AAPLX.toLowerCase())).toEqual({ kind: "unrecognised" }); // base58 is case-sensitive
  });
});

describe("prices", () => {
  it("product price is live only when CoinGecko matched the mint and updated recently", () => {
    expect(productPrice(liveCtx("apple-xstocks-aaplx", 250.12)).price).toMatchObject({ state: "live", usd: "250.12", basis: "token" });
    const old = productPrice(liveCtx("apple-xstocks-aaplx", 250.12, "2026-12-10T11:00:00.000Z")).price;
    expect(old).toMatchObject({ state: "stale", at: "2026-12-10T11:00:00.000Z" });
  });

  it("a stale view stays stale and says when and why; mismatch and missing data are not priced", () => {
    const stale: ProductLiveContext = {
      state: "stale",
      fetchedAt: "2026-12-10T10:00:00.000Z",
      failedAt: FETCHED,
      reason: "rate-limited",
      view: { ...matched("p", "t"), market: market(250) },
    };
    const s = productPrice(stale);
    expect(s.check).toBe("confirmed-earlier");
    expect(s.price.state).toBe("stale");
    expect(s.price.state === "stale" && s.price.reason).toMatch(/fetched 10 Dec 2026, 10:00 UTC.*rate limit/);
    const mismatch = productPrice({
      state: "live",
      fetchedAt: FETCHED,
      view: { productId: "p", check: { status: "mint-mismatch", tokenId: "t", tokenName: "t", platformAddress: null } as never, market: null, marketNote: null },
    });
    expect(mismatch).toMatchObject({ check: "mismatch", price: { state: "none" } });
    expect(productPrice({ state: "not-integrated" }).price.state).toBe("none");
    expect(productPrice({ state: "unavailable", reason: "auth" }).price).toMatchObject({ state: "none", reason: expect.stringMatching(/credentials/) });
  });

  it("SOL and USDC use their own CoinGecko prices with the same rules", () => {
    expect(basePrice(LIVE_BASE.sol, "sol")).toMatchObject({ state: "live", usd: "150.25", basis: "sol" });
    expect(basePrice({ state: "unavailable", reason: "network" }, "usdc").state).toBe("none");
    expect(basePrice({ state: "stale", market: coin("usd-coin", 1), fetchedAt: "2026-12-10T08:00:00.000Z", failedAt: FETCHED, reason: "server" }, "usdc").state).toBe("stale");
  });
});

describe("buildPortfolio", () => {
  it("empty wallet (captured): SOL is a genuine zero, nothing excluded, total $0.00", () => {
    const p = buildPortfolio(inputs());
    expect(p.holdings).toHaveLength(1);
    expect(p.holdings[0]).toMatchObject({ identity: { kind: "sol" }, rawAmount: "0", amount: "0", valueCents: "0" });
    expect(p.balancesComplete).toBe(true);
    expect(p.totals).toMatchObject({ headlineCents: "0", headlineBlockers: [], excluded: [] });
    expect(p.allocation.basis).toBe("headline");
    expect(p.allocation.groups.asset).toEqual([]);
  });

  it("applies the active multiplier from the captured mint read and values exactly", () => {
    const p = buildPortfolio(
      inputs({
        sol: { ok: true, value: "2000000000" },
        token2022: { ok: true, value: [owned(AAPLX, "100000000", 8)] },
        products: new Map([["apple-xstocks-aaplx", liveCtx("apple-xstocks-aaplx", 250.12)]]),
      }),
    );
    const aaplx = p.holdings.find((h) => h.mint === AAPLX)!;
    // raw 100000000 x 1.0038023030588032 = 100380230.3058... -> truncated to 100380230 base units -> 1.0038023
    expect(aaplx).toMatchObject({ amount: "1.0038023", multiplier: "1.0038023030588032", valueCents: "25107", valueBasis: "live" });
    expect(aaplx.identity).toMatchObject({ kind: "product", coingecko: "confirmed" });
    // SOL 2 x 150.25 = $300.50; total $551.57
    expect(p.totals.headlineCents).toBe(String(30050 + 25107));
    expect(p.allocation.basis).toBe("headline");
    expect(p.allocation.groups.asset.map((g) => [g.label, g.bp])).toEqual([
      ["Apple", Math.round((25107 / 55157) * 10000)],
      ["Not an RWA product", 10000 - Math.round((25107 / 55157) * 10000)],
    ]);
    expect(p.allocation.groups.asset.reduce((s, g) => s + g.bp, 0)).toBe(10000);
    expect(p.allocation.groups.category[0]).toMatchObject({ label: "Stocks", kind: "rwa" });
    expect(p.allocation.groups.issuer[1]).toMatchObject({ label: "Not an RWA product", members: ["SOL"] });
  });

  it("no headline with a stale price: a labelled subtotal includes it, and the blocker says so", () => {
    const p = buildPortfolio(
      inputs({
        token2022: { ok: true, value: [owned(AAPLX, "100000000", 8)] },
        products: new Map([["apple-xstocks-aaplx", liveCtx("apple-xstocks-aaplx", 250.12, "2026-12-10T09:00:00.000Z")]]),
      }),
    );
    expect(p.totals.headlineCents).toBeNull();
    expect(p.totals.headlineBlockers).toEqual(["AAPLx (xStocks) has only a stale price."]);
    expect(p.totals).toMatchObject({ pricedSubtotalCents: "25107", subtotalIncludesStale: true });
    expect(p.holdings.find((h) => h.mint === AAPLX)?.valueBasis).toBe("stale");
    expect(p.allocation.basis).toBe("subtotal");
  });

  it("unrecognised tokens are listed by mint, never valued, and do not block the headline", () => {
    const p = buildPortfolio(
      inputs({
        sol: { ok: true, value: "1000000000" },
        token: { ok: true, value: [owned(UNKNOWN, "5000000", 6), owned("Ds7sKdCQAm9W4bRiT6ewgFG4oVVZ6c4CiRbs4wFGmxGa", "0", 6)] },
      }),
    );
    const u = p.holdings.find((h) => h.mint === UNKNOWN)!;
    expect(u).toMatchObject({ identity: { kind: "unrecognised" }, amount: "5", price: { state: "none" }, valueCents: null });
    expect(p.hiddenEmptyAccounts).toBe(1);
    expect(p.totals.headlineCents).toBe("15025");
    expect(p.totals.excluded).toEqual([{ label: "1 unrecognised token", reason: "Listed under Holdings by mint address. Not recognised by Gekko Studio, so not valued." }]);
  });

  it("counts unrecognised tokens with a thousands separator", () => {
    // Constructed: 1,234 distinct placeholder mints, none in the catalogue.
    const many = Array.from({ length: 1234 }, (_, i) => owned(`ConstructedUnrecognisedMint${i}`, "1", 0));
    const p = buildPortfolio(inputs({ token: { ok: true, value: many } }));
    expect(p.totals.excluded.map((e) => e.label)).toEqual(["1,234 unrecognised tokens"]);
    expect(p.holdings.filter((h) => h.identity.kind === "unrecognised")).toHaveLength(1234);
  });

  it("partial read: no headline, a blocker names the missing part, and nothing is shown as zero", () => {
    const p = buildPortfolio(inputs({ sol: { ok: true, value: "1000000000" }, token2022: { ok: false, message: "The Solana network provider is busy (rate limited). Try again shortly." } }));
    expect(p.balancesComplete).toBe(false);
    expect(p.reads.token2022.ok).toBe(false);
    expect(p.totals.headlineCents).toBeNull();
    expect(p.totals.headlineBlockers[0]).toMatch(/Token-2022 tokens could not be read/);
    expect(p.totals.pricedSubtotalCents).toBe("15025");
  });

  it("failed SOL read leaves SOL out instead of showing zero", () => {
    const p = buildPortfolio(inputs({ sol: { ok: false, message: "x" } }));
    expect(p.holdings.find((h) => h.identity.kind === "sol")).toBeUndefined();
    expect(p.totals.headlineCents).toBeNull();
  });

  it("a Token-2022 holding whose mint could not be read has no amount and blocks the headline", () => {
    const p = buildPortfolio(
      inputs({
        token2022: { ok: true, value: [owned(AAPLX, "100000000", 8)] },
        mints: { ok: false, message: "The Solana network took too long to respond." },
        products: new Map([["apple-xstocks-aaplx", liveCtx("apple-xstocks-aaplx", 250)]]),
      }),
    );
    const h = p.holdings.find((x) => x.mint === AAPLX)!;
    expect(h).toMatchObject({ amount: null, valueCents: null });
    expect(h.amountNote).toMatch(/multiplier cannot be ruled out/);
    expect(p.totals.headlineCents).toBeNull();
  });

  it("amounts of 1,000 or more stay ungrouped exact decimals and value correctly (regression)", () => {
    const p = buildPortfolio(
      inputs({
        sol: { ok: true, value: "1500000000000" }, // 1,500 SOL
        token: { ok: true, value: [owned(USDC, "1234567890123", 6)] }, // 1,234,567.890123 USDC
        token2022: { ok: true, value: [owned(AAPLX, "500000000000", 8)] }, // 5,000 raw units before the multiplier
        products: new Map([["apple-xstocks-aaplx", liveCtx("apple-xstocks-aaplx", 250.12)]]),
      }),
    );
    expect(p.holdings.find((h) => h.identity.kind === "sol")).toMatchObject({ amount: "1500", valueCents: "22537500" });
    expect(p.holdings.find((h) => h.mint === USDC)).toMatchObject({ amount: "1234567.890123", valueCents: "123432098" }); // 1,234,320.97654… -> $1,234,320.98
    const aaplx = p.holdings.find((h) => h.mint === AAPLX)!;
    expect(aaplx.amount).toBe("5019.01151529");
    expect(aaplx.valueCents).toBe("125535516");
    expect(p.holdings.every((h) => h.amount === null || !h.amount.includes(","))).toBe(true);
  });

  it("an original-Token-program holding stays exact without a mint read (no extensions possible)", () => {
    const p = buildPortfolio(inputs({ token: { ok: true, value: [owned(USDC, "1234567", 6)] }, mints: { ok: false, message: "x" } }));
    expect(p.holdings.find((h) => h.mint === USDC)).toMatchObject({ amount: "1.234567", valueCents: "123" }); // 1.234567 x 0.9998
  });

  it("a recognised holding without a price blocks the headline and is excluded with the reason", () => {
    const p = buildPortfolio(inputs({ token2022: { ok: true, value: [owned(SECURITIZE, "1000000", 6)] }, products: new Map([["apple-securitize-aapl", { state: "unavailable", reason: "rate-limited" }]]) }));
    expect(p.totals.headlineCents).toBeNull();
    expect(p.totals.excluded[0]).toMatchObject({ label: "AAPL (Securitize)", reason: expect.stringMatching(/rate limit/) });
  });

  it("zero-balance recognised tokens are shown as zero and need no price", () => {
    const p = buildPortfolio(inputs({ token2022: { ok: true, value: [owned(AAPLON, "0", 9)] } }));
    expect(p.holdings.find((h) => h.mint === AAPLON)).toMatchObject({ amount: "0" });
    expect(p.totals.headlineCents).toBe("0");
  });

  it("orders holdings by kind (SOL, wrapped SOL, USDC, catalogue order, then unrecognised), not by value", () => {
    const p = buildPortfolio(
      inputs({
        token: { ok: true, value: [owned(UNKNOWN, "1", 0), owned(USDC, "1", 6), owned(WSOL, "1", 9)] },
        token2022: { ok: true, value: [owned(SECURITIZE, "1", 6), owned(AAPLX, "1", 8)] },
      }),
    );
    expect(p.holdings.map((h) => h.identity.kind === "product" ? h.identity.productId : h.identity.kind)).toEqual([
      "sol",
      "wrapped-sol",
      "usdc",
      "apple-xstocks-aaplx",
      "apple-securitize-aapl",
      "unrecognised",
    ]);
  });
});
