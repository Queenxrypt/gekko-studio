import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { TOKENISED_PRODUCTS } from "@/lib/catalogue/catalogue";
import type { JupiterClient } from "@/lib/jupiter/client";
import type { SolanaReader } from "@/lib/solana/rpc";
import { bytesToBase64 } from "./bytes";
import { CLAIM_TTL_MS, createRedisOrderStore, getOrderStore, ORDER_RECORD_TTL_MS, OrderStoreError, parseIssuedOrder } from "./order-store";
import { APPROVE_ALL, AAPLX, decision, jupiterOrder, LIVE_MATCHED, NOW, signTransactionWith, SOLANA_MARKET, testWallet, tokenState, unsignedTransaction } from "./purchase-test-fixtures";
import { createTradeService } from "./service";
import { ORDER_TTL_MS } from "./swap-input";

/**
 * INTEGRATION TESTS: the real order store client talks HTTP to a local server
 * that implements the Redis commands it uses (GET, SET with PX and NX), and
 * separate Trade service instances stand in for serverless instances.
 * A real Upstash database has not been used: none is provisioned.
 */

const TOKEN = "test-token-not-a-secret";
const data = new Map<string, { value: string; expiresAt: number }>();
let mode: "ok" | "error" | "garbage" | "hang-up" = "ok";
let clock = 0;
let server: Server;
let url: string;
const seen: unknown[][] = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const send = (status: number, json: unknown) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(json));
      };
      if (mode === "hang-up") return void req.socket.destroy();
      if (mode === "error") return send(500, { error: "down" });
      if (mode === "garbage") return send(200, { unexpected: true });
      if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(401, { error: "WRONGPASS" });
      const args = JSON.parse(body) as unknown[];
      seen.push(args);
      const [cmd, key] = args as [string, string];
      const current = data.get(key);
      const alive = current && current.expiresAt > clock ? current : undefined;
      if (cmd === "GET") return send(200, { result: alive?.value ?? null });
      const [, , value, px, ttl, nx] = args as [string, string, string, string, number, string];
      if (cmd !== "SET" || px !== "PX" || nx !== "NX") return send(400, { error: "ERR syntax error" });
      if (alive) return send(200, { result: null });
      data.set(key, { value, expiresAt: clock + ttl });
      send(200, { result: "OK" });
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => void server.close(() => r())));
beforeEach(() => {
  data.clear();
  seen.length = 0;
  mode = "ok";
  clock = 0;
});

const WALLET = testWallet();
const UNSIGNED = unsignedTransaction([WALLET]);
const SIGNED = bytesToBase64(signTransactionWith(UNSIGNED, WALLET));
const execute = vi.fn<JupiterClient["execute"]>(async () => ({ status: "success", signature: "s", slot: "1", totalInputAmount: null, totalOutputAmount: null }));

/** One serverless instance: its own service and its own store client, nothing shared but the database. */
function instance(nowMs = NOW) {
  const wallet = { solLamports: "1", usdc: { totalRaw: "0", account: { state: "none" as const } }, product: { totalRaw: "0", account: { state: "none" as const } }, readAt: "x" };
  return createTradeService({
    products: TOKENISED_PRODUCTS,
    reader: {
      readTokenState: async () => ({ ...tokenState, readAt: new Date(nowMs).toISOString() }),
      readWallet: async () => wallet,
      readSignatureStatus: async () => ({ state: "confirmed", slot: 1 }),
    } as SolanaReader,
    jupiter: { order: async () => ({ ...jupiterOrder, requestId: "shared-1", transaction: bytesToBase64(UNSIGNED) }), execute },
    getAssetLive: async () => ({ state: "live", rwaId: "apple", fetchedAt: "x", products: { [AAPLX.id]: LIVE_MATCHED.view }, unmappedSolanaTokens: [], marketFailure: null }),
    getSolanaMarket: async () => SOLANA_MARKET,
    orderStore: createRedisOrderStore({ url, token: TOKEN }),
    verifier: { verify: async () => ({ state: "ok", received: "1" }) },
    eligibility: { check: async () => ({ state: "decided", decision: decision({ wallet: WALLET.address }) }) },
    now: () => nowMs,
    policy: APPROVE_ALL,
  });
}
const request = { productId: AAPLX.id, input: "sol", amount: "100000000", taker: WALLET.address };
const submission = { productId: AAPLX.id, requestId: "shared-1", signedTransaction: SIGNED };

describe("orders across server instances", () => {
  beforeEach(() => void execute.mockClear());

  it("an order issued by one instance is submitted once across all others", async () => {
    expect(await instance().order(request)).toMatchObject({ ok: true });
    const results = await Promise.all(Array.from({ length: 6 }, () => instance().execute(submission)));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok).every((r) => "error" in r && r.error === "already-submitted")).toBe(true);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("an order expires on every instance", async () => {
    await instance().order(request);
    expect(await instance(NOW + ORDER_TTL_MS).execute(submission)).toMatchObject({ status: 410, error: "order-expired" });
    expect(execute).not.toHaveBeenCalled();
  });

  it("refuses to issue or submit while the database fails, then works again", async () => {
    await instance().order(request);
    for (const failing of ["error", "garbage", "hang-up"] as const) {
      mode = failing;
      expect(await instance().execute(submission), failing).toMatchObject({ ok: false, status: 503 });
      expect(await instance().order(request), failing).toMatchObject({ ok: false, status: 503 });
    }
    expect(execute).not.toHaveBeenCalled();
    mode = "ok";
    expect(await instance().execute(submission)).toMatchObject({ ok: true });
  });

  it("never stores a transaction or a signature", async () => {
    await instance().order(request);
    await instance().execute(submission);
    const stored = JSON.stringify([...data.values()]);
    expect(stored).not.toContain(bytesToBase64(UNSIGNED));
    expect(stored).not.toContain(SIGNED);
  });
});

describe("order store client", () => {
  const store = (token = TOKEN) => createRedisOrderStore({ url, token });

  it("keeps a claim for longer than its order can exist", async () => {
    expect(CLAIM_TTL_MS).toBeGreaterThan(ORDER_RECORD_TTL_MS);
    expect(ORDER_RECORD_TTL_MS).toBeGreaterThan(ORDER_TTL_MS);
    expect(await store().claim("a")).toBe(true);
    clock = ORDER_RECORD_TTL_MS + 1;
    expect(await store().claim("a")).toBe(false);
    expect(seen[0]).toEqual(["SET", "gekko:claim:a", "1", "PX", CLAIM_TTL_MS, "NX"]);
  });

  it("does not overwrite an existing order and rejects a corrupted one", async () => {
    await instance().order(request);
    await expect(store().save("shared-1", (await store().get("shared-1"))!)).rejects.toThrow(OrderStoreError);
    for (const text of ["not json", "{}", "null", JSON.stringify({ ...(await store().get("shared-1")), messageHash: "x" })]) {
      expect(() => parseIssuedOrder(text)).toThrow(OrderStoreError);
    }
    expect(await store().get("missing")).toBeNull();
  });

  it("reports failures without the address or token", async () => {
    const error = await store("wrong").claim("a").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(OrderStoreError);
    mode = "hang-up";
    const network = await store().get("a").catch((e: unknown) => e);
    for (const e of [error, network]) expect(String(e)).not.toMatch(/127\.0\.0\.1|test-token|wrong/);
  });

  it("has no store, and so no orders, when nothing is configured", () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("KV_REST_API_URL", "");
    expect(getOrderStore()).toBeNull();
    vi.unstubAllEnvs();
  });
});
