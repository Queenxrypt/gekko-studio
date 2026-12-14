import { describe, expect, it } from "vitest";
import { FAILURE_LIFE, failureLife, parseRetryAfter, SUCCESS_LIFE } from "./cache-policy";
import { CoinGeckoError, toFailure, type CoinGeckoFailure } from "./errors";

const failure = (kind: CoinGeckoFailure["kind"], retryAfterSeconds: number | null = null): CoinGeckoFailure => ({
  kind,
  status: kind === "rate-limited" ? 429 : 500,
  errorCode: null,
  retryAfterSeconds,
});

describe("cache lifetimes", () => {
  it("reuses a successful result for 5 minutes and keeps expire after revalidate", () => {
    expect(SUCCESS_LIFE).toEqual({ stale: 300, revalidate: 300, expire: 600 });
    expect(SUCCESS_LIFE.expire).toBeGreaterThan(SUCCESS_LIFE.revalidate);
  });

  it("caches ordinary failures briefly, as before", () => {
    for (const kind of ["server", "timeout", "network", "malformed", "auth"] as const) expect(failureLife(failure(kind))).toEqual(FAILURE_LIFE);
    expect(failureLife(failure("rate-limited"))).toEqual(FAILURE_LIFE); // 429 without Retry-After
  });

  it("holds a rate-limited failure until Retry-After has passed, so no request is sent earlier", () => {
    const life = failureLife(failure("rate-limited", 120));
    expect(life.revalidate).toBe(120);
    expect(life.expire).toBeGreaterThan(life.revalidate);
  });

  it("never shortens Retry-After: at least 15 seconds, no upper limit, fractions rounded up", () => {
    expect(failureLife(failure("rate-limited", 0)).revalidate).toBe(15);
    expect(failureLife(failure("rate-limited", 2.2)).revalidate).toBe(15);
    expect(failureLife(failure("rate-limited", 60.1)).revalidate).toBe(61);
    for (const seconds of [601, 3600, 86_400]) {
      const life = failureLife(failure("rate-limited", seconds));
      expect(life.revalidate, String(seconds)).toBe(seconds);
      expect(life.expire).toBeGreaterThan(life.revalidate);
    }
  });

  it("ignores Retry-After on failures other than rate limits", () => {
    expect(failureLife(failure("server", 120))).toEqual(FAILURE_LIFE);
  });
});

describe("parseRetryAfter", () => {
  const NOW = Date.parse("2026-12-13T12:00:00Z");
  it("reads delay-seconds", () => {
    expect(parseRetryAfter("30", NOW)).toBe(30);
    expect(parseRetryAfter(" 0 ", NOW)).toBe(0);
  });
  it("reads an HTTP date as seconds from now, never negative", () => {
    expect(parseRetryAfter("Sun, 13 Dec 2026 12:01:30 GMT", NOW)).toBe(90);
    expect(parseRetryAfter("Sun, 13 Dec 2026 11:00:00 GMT", NOW)).toBe(0);
  });
  it("returns null when absent or unreadable", () => {
    for (const v of [null, "", "soon", "-5", "1.5"]) expect(parseRetryAfter(v, NOW), String(v)).toBeNull();
  });
});

describe("toFailure", () => {
  it("keeps Retry-After in the cacheable failure", () => {
    const error = new CoinGeckoError("rate-limited", "429", { status: 429, retryAfterSeconds: 45 });
    expect(toFailure(error)).toEqual({ kind: "rate-limited", status: 429, errorCode: null, retryAfterSeconds: 45 });
  });
});
