import { describe, expect, it } from "vitest";
import { RPC_AAPLON_WITH_CLOCK, RPC_AAPLX_WITH_CLOCK, RPC_SECURITIZE_WITH_CLOCK } from "./test-fixtures";
import { parseTokenState, TokenStateParseError } from "./token-state";

const READ_AT = "2026-12-10T12:00:00.000Z";
const clone = (v: unknown): unknown => JSON.parse(JSON.stringify(v));

describe("parseTokenState (real getMultipleAccounts response, mint + Clock in one call)", () => {
  it("reads AAPLx: Token-2022, decimals, extensions and the multiplier active at the same slot's clock", () => {
    const s = parseTokenState("XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", RPC_AAPLX_WITH_CLOCK, READ_AT);
    expect(s.program).toBe("token-2022");
    expect(s.decimals).toBe(8);
    expect(s.slot).toBe(479615623);
    expect(s.unixTimestamp).toBe(1796866280);
    expect(s.scaledUi).toEqual({ multiplier: "1.0032690125398187", newMultiplier: "1.0038023030588032", newMultiplierEffectiveTimestamp: 1794447000 });
    expect(s.multiplier).toBe("1.0038023030588032");
    expect(s.paused).toBe(false);
    expect(s.defaultAccountState).toBe("initialized");
    expect(s.extensions.map((e) => e.name)).toContain("permanentDelegate");
    expect(s.freezeAuthority).not.toBeNull();
  });

  it("uses the old multiplier when the clock is before the effective timestamp", () => {
    const fx = clone(RPC_AAPLX_WITH_CLOCK) as { value: [unknown, { data: { parsed: { info: { unixTimestamp: number } } } }] };
    fx.value[1].data.parsed.info.unixTimestamp = 1794446999;
    expect(parseTokenState("XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", fx, READ_AT).multiplier).toBe("1.0032690125398187");
  });

  it("reads Ondo's 9-decimal mint and Securitize's frozen default account state", () => {
    expect(parseTokenState("123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo", RPC_AAPLON_WITH_CLOCK, READ_AT).decimals).toBe(9);
    const sec = parseTokenState("3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD", RPC_SECURITIZE_WITH_CLOCK, READ_AT);
    expect(sec.defaultAccountState).toBe("frozen");
    expect(sec.multiplier).toBe("1");
  });

  it("rejects missing accounts, non-token owners and malformed data", () => {
    const missing = clone(RPC_AAPLX_WITH_CLOCK) as { value: unknown[] };
    missing.value[0] = null;
    expect(() => parseTokenState("x", missing, READ_AT)).toThrow(TokenStateParseError);

    const wrongOwner = clone(RPC_AAPLX_WITH_CLOCK) as { value: [{ owner: string }] };
    wrongOwner.value[0].owner = "11111111111111111111111111111111";
    expect(() => parseTokenState("x", wrongOwner, READ_AT)).toThrow(/token program/);

    const badMultiplier = clone(RPC_AAPLX_WITH_CLOCK) as { value: [{ data: { parsed: { info: { extensions: { extension: string; state: Record<string, unknown> }[] } } } }] };
    const ext = badMultiplier.value[0].data.parsed.info.extensions.find((e) => e.extension === "scaledUiAmountConfig");
    if (ext) ext.state.newMultiplier = "NaN";
    expect(() => parseTokenState("x", badMultiplier, READ_AT)).toThrow(/decimal/);

    expect(() => parseTokenState("x", { value: [] }, READ_AT)).toThrow();
    expect(() => parseTokenState("x", null, READ_AT)).toThrow();
  });
});
