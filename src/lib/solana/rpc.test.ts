import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { RPC_AAPLX_WITH_CLOCK } from "@/lib/trade/test-fixtures";
import { CLOCK_SYSVAR } from "@/lib/trade/token-state";
import { MissingServerEnvError } from "@/lib/env/server";
import { createRpcCall, createSolanaReader, RpcError } from "./rpc";

const FAKE_URL = "https://rpc.example.invalid/?api-key=test-fixture-not-a-real-key";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe("Solana RPC client", () => {
  it("reads the mint and the Clock sysvar in one getMultipleAccounts call", async () => {
    const fetchImpl = vi.fn(async () => json(200, { jsonrpc: "2.0", id: 1, result: RPC_AAPLX_WITH_CLOCK }));
    const reader = createSolanaReader(createRpcCall({ getUrl: () => FAKE_URL, fetchImpl: fetchImpl as unknown as typeof fetch }));
    const state = await reader.readTokenState("XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const body = JSON.parse((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.method).toBe("getMultipleAccounts");
    expect(body.params[0]).toEqual(["XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", CLOCK_SYSVAR]);
    expect(body.params[1]).toEqual({ encoding: "jsonParsed", commitment: "confirmed" });
    expect(state.multiplier).toBe("1.0038023030588032");
  });

  it("maps configuration, rate-limit, provider and format errors without exposing the URL", async () => {
    const missing = createRpcCall({ getUrl: () => {
        throw new MissingServerEnvError("SOLANA_RPC_URL");
      }, });
    await expect(missing("getBalance", [])).rejects.toMatchObject({ kind: "not-configured" });

    const cases: [() => Promise<Response>, string][] = [
      [async () => json(429, {}), "rate-limited"],
      [async () => json(200, { error: { code: 429, message: "Too many requests" } }), "rate-limited"],
      [async () => json(200, { error: { code: -32602, message: "bad" } }), "rpc-error"],
      [async () => new Response("not json", { status: 200 }), "malformed"],
      [async () => Promise.reject(new TypeError("fetch failed")), "network"],
    ];
    for (const [impl, kind] of cases) {
      const call = createRpcCall({ getUrl: () => FAKE_URL, fetchImpl: vi.fn(impl) as unknown as typeof fetch });
      const error = await call("getBalance", []).catch((e: unknown) => e as RpcError);
      expect(error).toBeInstanceOf(RpcError);
      expect((error as RpcError).kind).toBe(kind);
      expect((error as RpcError).message).not.toContain("example.invalid");
      expect((error as RpcError).message).not.toContain("test-fixture");
    }
  });

  it("reports a malformed account as malformed", async () => {
    const reader = createSolanaReader(async () => ({ value: [null, null] }));
    await expect(reader.readTokenState("x")).rejects.toMatchObject({ kind: "malformed" });
  });
});
