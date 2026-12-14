import { describe, expect, it } from "vitest";
import { RPC_AAPLON_WITH_CLOCK, RPC_AAPLX_WITH_CLOCK, RPC_GOLD_WITH_CLOCK, RPC_SECURITIZE_WITH_CLOCK } from "./test-fixtures";
import { highestTransferFeeBps, readTokenControls } from "./controls";
import { RPC_MINTS_WITH_CLOCK } from "@/lib/portfolio/test-fixtures";
import { parseTokenState, parseTokenStates, TokenStateParseError } from "./token-state";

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

describe("parseTokenStates (real getMultipleAccounts response: six mints + Clock in one call)", () => {
  // Captured fixture: AAPLx, AAPLon, Backpack AAPL, Securitize AAPL, USDC, wrapped SOL, then the Clock.
  const MINTS = [
    "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
    "123mYEnRLM2LLYsJW3K6oyYh8uP1fngj732iG638ondo",
    "AAPLEDt8RpzPgXyhvFzkMBofvFSQw9gpeMCoUdPdLnB8",
    "3J7XcwApkHKUKnNL6bbrA5pmFhCKZ3RB9VG63aAukBzD",
    "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    "So11111111111111111111111111111111111111112",
  ];

  it("parses every mint against the one Clock from the same response", () => {
    const states = parseTokenStates(MINTS, RPC_MINTS_WITH_CLOCK, "2026-12-10T00:00:00.000Z");
    expect([...states.keys()]).toEqual(MINTS);
    const all = [...states.values()].map((r) => (r.ok ? r.state : null));
    expect(all.every((s) => s !== null)).toBe(true);
    const slots = new Set(all.map((s) => s!.slot));
    expect(slots).toEqual(new Set([479797969]));
    expect(all.every((s) => s!.unixTimestamp === 1796905365)).toBe(true);
  });

  it("selects each active multiplier at that Clock and leaves plain mints unscaled", () => {
    const states = parseTokenStates(MINTS, RPC_MINTS_WITH_CLOCK, "2026-12-10T00:00:00.000Z");
    const aaplx = states.get(MINTS[0]);
    const usdc = states.get(MINTS[4]);
    const wsol = states.get(MINTS[5]);
    if (!aaplx?.ok || !usdc?.ok || !wsol?.ok) throw new Error("expected parsed states");
    // xStocks' new multiplier took effect at 1794447000, before the captured Clock (1796905365).
    expect(aaplx.state.scaledUi?.newMultiplierEffectiveTimestamp).toBe(1794447000);
    expect(aaplx.state.multiplier).toBe(aaplx.state.scaledUi?.newMultiplier);
    expect(aaplx.state.program).toBe("token-2022");
    expect(aaplx.state.decimals).toBe(8);
    expect(usdc.state).toMatchObject({ program: "token", decimals: 6, multiplier: null, scaledUi: null });
    expect(wsol.state).toMatchObject({ program: "token", decimals: 9, multiplier: null });
  });

  it("fails one missing or malformed mint on its own, but fails the whole read without a valid Clock", () => {
    const body = structuredClone(RPC_MINTS_WITH_CLOCK) as { value: unknown[] };
    body.value[1] = null;
    body.value[2] = { owner: "11111111111111111111111111111111", data: {} };
    const states = parseTokenStates(MINTS, body, "t");
    expect(states.get(MINTS[0])?.ok).toBe(true);
    expect(states.get(MINTS[1])).toEqual({ ok: false, reason: "mint account not found" });
    expect(states.get(MINTS[2])).toEqual({ ok: false, reason: "mint is not owned by a token program" });

    const noClock = structuredClone(RPC_MINTS_WITH_CLOCK) as { value: unknown[] };
    noClock.value[6] = null;
    expect(() => parseTokenStates(MINTS, noClock, "t")).toThrow(TokenStateParseError);
    expect(() => parseTokenStates(MINTS.slice(0, 5), RPC_MINTS_WITH_CLOCK, "t")).toThrow(/expected 6 accounts/);
  });
});

describe("gold tokens (real response captured 2026-12-13)", () => {
  const PAXG = "5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW";
  const XAUT0 = "AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P";
  const states = parseTokenStates([PAXG, XAUT0], RPC_GOLD_WITH_CLOCK, READ_AT);
  const state = (mint: string) => {
    const r = states.get(mint);
    if (!r || !r.ok) throw new Error(`no state for ${mint}`);
    return r.state;
  };

  it("reads an original SPL Token mint with no extensions and no multiplier (XAUt0)", () => {
    const s = state(XAUT0);
    expect(s.program).toBe("token");
    expect(s.decimals).toBe(6);
    expect(s.extensions).toEqual([]);
    expect(s.scaledUi).toBeNull();
    expect(s.multiplier).toBeNull();
    expect(s.defaultAccountState).toBeNull();
  });

  it("reads a Token-2022 mint with a transfer fee and no Scaled UI Amount (PAXG)", () => {
    const s = state(PAXG);
    expect(s.program).toBe("token-2022");
    expect(s.extensions.map((e) => e.name)).toContain("transferFeeConfig");
    expect(s.multiplier).toBeNull();
  });

  it("names each PAXG and XAUt0 control and the address that holds it", () => {
    const held = (mint: string) => Object.fromEntries(readTokenControls(state(mint)).filter((c) => c.severity === "disclose").map((c) => [c.key, c.authority]));
    const PAXOS_KEY = "2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk";
    expect(held(PAXG)).toMatchObject({ "permanent-delegate": PAXOS_KEY, "transfer-fee": PAXOS_KEY, "mint-close": PAXOS_KEY, "confidential-transfer-fee": PAXOS_KEY });
    expect(Object.keys(held(XAUT0)).sort()).toEqual(["freeze-authority", "mint-authority"]);
    expect(highestTransferFeeBps(state(PAXG))).toBe(0);
    expect(highestTransferFeeBps(state(XAUT0))).toBe(0);
  });

  it("refuses a pause setting it cannot read instead of assuming the token is not paused", () => {
    const body = clone(RPC_AAPLX_WITH_CLOCK) as { value: [{ data: { parsed: { info: { extensions: { extension: string; state: Record<string, unknown> }[] } } } }] };
    delete body.value[0].data.parsed.info.extensions.find((e) => e.extension === "pausableConfig")!.state.paused;
    expect(() => parseTokenState("x", body, READ_AT)).toThrow(/paused/);
  });
});
