import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { JUP_ERROR_SOL_AAPLON, JUP_QUOTE_SOL_AAPLX } from "@/lib/trade/test-fixtures";
import { createJupiterClient, describeJupiterError, JupiterError } from "./client";

const FAKE_KEY = "test-fixture-not-a-real-key";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const req = { inputMint: "So11111111111111111111111111111111111111112", outputMint: "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp", amount: "100000000" };

function client(fetchImpl: typeof fetch, key: string | null = null) {
  let t = 0;
  const sleep = vi.fn(async (ms: number) => {
    t += ms;
  });
  return { c: createJupiterClient({ fetchImpl, getApiKey: () => key, now: () => t, sleep }), sleep };
}

describe("Jupiter client", () => {
  it("requests /order with raw amounts, no taker for a quote, and no key header when keyless", async () => {
    const fetchImpl = vi.fn(async () => json(200, JUP_QUOTE_SOL_AAPLX));
    const { c } = client(fetchImpl as unknown as typeof fetch);
    const order = await c.order(req);
    expect(order.outAmount).toBe("1739536");
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe(`https://api.jup.ag/swap/v2/order?inputMint=${req.inputMint}&outputMint=${req.outputMint}&amount=100000000`);
    expect((init.headers as Record<string, string>)["x-api-key"]).toBeUndefined();
  });

  it("sends the key only as the x-api-key header, never in the URL", async () => {
    const fetchImpl = vi.fn(async () => json(200, JUP_QUOTE_SOL_AAPLX));
    const { c } = client(fetchImpl as unknown as typeof fetch, FAKE_KEY);
    await c.order({ ...req, taker: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU" });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).not.toContain(FAKE_KEY);
    expect(String(url)).toContain("taker=7xKX");
    expect((init.headers as Record<string, string>)["x-api-key"]).toBe(FAKE_KEY);
  });

  it("spaces keyless requests to respect 0.5 requests per second", async () => {
    const fetchImpl = vi.fn(async () => json(200, JUP_QUOTE_SOL_AAPLX));
    const { c, sleep } = client(fetchImpl as unknown as typeof fetch);
    await c.order(req);
    await c.order(req);
    expect(sleep).toHaveBeenCalledWith(2_100);
  });

  it("maps errors: unsupported pair, rate limit, server, malformed, timeout", async () => {
    const run = async (impl: () => Promise<Response>) => {
      const { c } = client(vi.fn(impl) as unknown as typeof fetch);
      return c.order(req).then(
        () => null,
        (e: unknown) => e as JupiterError,
      );
    };
    const rejected = await run(async () => json(400, JUP_ERROR_SOL_AAPLON));
    expect(rejected?.kind).toBe("rejected");
    expect(describeJupiterError(rejected!)).toBe("Jupiter could not quote this swap: Only USDC is available for swapping with Ondo tokens");
    expect((await run(async () => json(429, {})))?.kind).toBe("rate-limited");
    expect((await run(async () => json(503, {})))?.kind).toBe("server");
    expect((await run(async () => json(200, { weird: true })))?.kind).toBe("malformed");
    expect((await run(async () => json(200, { error: "No routes found" })))?.providerMessage).toBe("No routes found");
    expect((await run(async () => Promise.reject(Object.assign(new Error("t"), { name: "TimeoutError" }))))?.kind).toBe("timeout");
  });

  it("posts signed transactions to /execute and parses the outcome", async () => {
    const fetchImpl = vi.fn(async () => json(200, { status: "Failed", code: -1005, error: "expired", signature: "sig" }));
    const { c } = client(fetchImpl as unknown as typeof fetch);
    const out = await c.execute("c2lnbmVk", "req-1");
    expect(out).toMatchObject({ status: "failed", code: -1005 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.jup.ag/swap/v2/execute");
    expect(JSON.parse(init.body as string)).toEqual({ signedTransaction: "c2lnbmVk", requestId: "req-1" });
  });

  it("treats an /execute timeout as unknown (thrown), not as a failure result", async () => {
    const { c } = client(vi.fn(async () => Promise.reject(Object.assign(new Error("t"), { name: "TimeoutError" }))) as unknown as typeof fetch);
    await expect(c.execute("x", "y")).rejects.toMatchObject({ kind: "timeout" });
  });
});
