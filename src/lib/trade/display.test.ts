import { describe, expect, it } from "vitest";
import { hasTransferFee } from "./display";
import { RPC_AAPLX_WITH_CLOCK, RPC_GOLD_WITH_CLOCK } from "./test-fixtures";
import { parseTokenState, parseTokenStates } from "./token-state";

const READ_AT = "2026-12-13T16:00:00.000Z";
const PAXG = "5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW";
const XAUT0 = "AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P";

describe("hasTransferFee", () => {
  const states = parseTokenStates([PAXG, XAUT0], RPC_GOLD_WITH_CLOCK, READ_AT);
  const state = (mint: string) => {
    const r = states.get(mint);
    if (!r || !r.ok) throw new Error(`no state for ${mint}`);
    return r.state;
  };

  it("is true for a real mint with the transfer fee extension (PAXG)", () => {
    expect(hasTransferFee(state(PAXG))).toBe(true);
  });

  it("is false for an original SPL Token mint (XAUt0) and for AAPLx", () => {
    expect(hasTransferFee(state(XAUT0))).toBe(false);
    expect(hasTransferFee(parseTokenState("XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", RPC_AAPLX_WITH_CLOCK, READ_AT))).toBe(false);
  });

  it("is false when the token state could not be read", () => {
    expect(hasTransferFee(null)).toBe(false);
  });
});
