import { describe, expect, it } from "vitest";
import { buildPortfolio } from "./model";
import { readPortfolioError, readPortfolioResponse } from "./client-api";
import { CAPTURED_EMPTY_OWNER } from "./test-fixtures";

const portfolio = buildPortfolio({
  owner: CAPTURED_EMPTY_OWNER,
  readAt: "2026-12-10T12:00:00.000Z",
  sol: { ok: true, value: "1500000000" },
  token: { ok: true, value: [] },
  token2022: { ok: false, message: "The Solana network took too long to respond." },
  mints: { ok: true, value: { states: new Map(), slot: null } },
  products: new Map(),
  baseMarkets: { sol: { state: "unavailable", reason: "network" }, usdc: { state: "unavailable", reason: "network" } },
});
// Loose JSON shape for tampering in tests.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- arbitrary mutation of parsed JSON
type Mut = Record<string, any>;
const body = () => JSON.parse(JSON.stringify({ ok: true, portfolio }));

describe("readPortfolioResponse", () => {
  it("round-trips a server portfolio", () => {
    expect(readPortfolioResponse(body())).toEqual(portfolio);
  });

  it("rejects malformed or tampered fields instead of guessing", () => {
    const cases: ((b: { portfolio: Mut }) => void)[] = [
      (b) => (b.portfolio.holdings[0].rawAmount = "1.5"),
      (b) => (b.portfolio.holdings[0].amount = "NaN"),
      (b) => (b.portfolio.holdings[0].identity = { kind: "product", symbol: "X" }),
      (b) => (b.portfolio.holdings[0].price = { state: "live", usd: "abc", at: "t", basis: "sol", change24h: null }),
      (b) => (b.portfolio.totals.headlineCents = 12.5),
      (b) => (b.portfolio.reads.sol = { ok: "yes" }),
      (b) => (b.portfolio.allocation.groups.asset = [{ key: "a", label: "A", kind: "rwa", members: [], cents: "-1", bp: 1 }]),
      (b) => delete b.portfolio.totals,
    ];
    for (const mutate of cases) {
      const b = body();
      mutate(b);
      expect(readPortfolioResponse(b)).toBeNull();
    }
    expect(readPortfolioResponse({ ok: false })).toBeNull();
    expect(readPortfolioResponse(null)).toBeNull();
  });

  it("error text comes from the body when present, else the fallback", () => {
    expect(readPortfolioError({ message: "busy" }, "fb")).toBe("busy");
    expect(readPortfolioError({}, "fb")).toBe("fb");
    expect(readPortfolioError("x".repeat(5), "fb")).toBe("fb");
  });
});
