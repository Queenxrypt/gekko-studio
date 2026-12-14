import "server-only";

import { getOrderStoreConfig } from "@/lib/env/server";
import { readOrder } from "./client-api";
import type { JupiterOrder } from "./jupiter";
import { isInputTokenId, type InputTokenId } from "./tokens";

/**
 * Orders this app issued, shared by every server instance. Serverless
 * instances do not share memory, so an in-memory list could neither find a
 * valid order reliably nor guarantee it is submitted only once.
 *
 * There is no fallback: without a configured, reachable store no order is
 * issued and nothing is submitted.
 */

export interface IssuedOrder {
  productId: string;
  input: InputTokenId;
  /** Raw amount the user asked to pay. */
  amount: string;
  taker: string;
  issuedAtMs: number;
  /** SHA-256 of the transaction message the user reviewed. */
  messageHash: string;
  /** The reviewed order, without its transaction. */
  order: JupiterOrder;
}

export interface OrderStore {
  /** Save a new order. Throws if it was not saved, including when the ID already exists. */
  save(requestId: string, order: IssuedOrder): Promise<void>;
  /** The order, or null when unknown. Throws when the store cannot answer. */
  get(requestId: string): Promise<IssuedOrder | null>;
  /** Atomically take the only permission to submit. True for exactly one caller, ever. Throws when unsure. */
  claim(requestId: string): Promise<boolean>;
}

export class OrderStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderStoreError";
  }
}

/**
 * Orders expire 30 s after they are issued (ORDER_TTL_MS, checked in
 * service.ts). Records are kept longer only so a late attempt gets a clear
 * "expired" answer. Claims outlive records, so a claim can never lapse while
 * its order still exists.
 */
export const ORDER_RECORD_TTL_MS = 10 * 60_000;
export const CLAIM_TTL_MS = 24 * 60 * 60_000;
const STORE_TIMEOUT_MS = 3_000;

const orderKey = (id: string) => `gekko:order:${id}`;
const claimKey = (id: string) => `gekko:claim:${id}`;

export function parseIssuedOrder(text: string): IssuedOrder {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    throw new OrderStoreError("stored order is not valid JSON");
  }
  const o = (typeof v === "object" && v !== null ? v : {}) as Record<string, unknown>;
  const order = readOrder(o.order);
  if (
    typeof o.productId !== "string" ||
    !isInputTokenId(o.input) ||
    typeof o.amount !== "string" ||
    typeof o.taker !== "string" ||
    typeof o.issuedAtMs !== "number" ||
    !Number.isSafeInteger(o.issuedAtMs) ||
    typeof o.messageHash !== "string" ||
    !/^[0-9a-f]{64}$/.test(o.messageHash) ||
    !order
  ) {
    throw new OrderStoreError("stored order has an unexpected shape");
  }
  return { productId: o.productId, input: o.input, amount: o.amount, taker: o.taker, issuedAtMs: o.issuedAtMs, messageHash: o.messageHash, order };
}

/** Redis over its REST interface (Upstash protocol): one JSON command per POST. No extra dependency. */
export function createRedisOrderStore(config: { url: string; token: string }, fetchImpl: typeof fetch = fetch): OrderStore {
  async function command(args: (string | number)[]): Promise<unknown> {
    let response: Response;
    let body: unknown;
    try {
      response = await fetchImpl(config.url, {
        method: "POST",
        headers: { authorization: `Bearer ${config.token}`, "content-type": "application/json" },
        body: JSON.stringify(args),
        signal: AbortSignal.timeout(STORE_TIMEOUT_MS),
        cache: "no-store",
      });
      body = await response.json();
    } catch {
      // The original error can contain the URL, so it is not passed on.
      throw new OrderStoreError("order store could not be reached");
    }
    if (!response.ok || typeof body !== "object" || body === null || !("result" in body)) {
      throw new OrderStoreError(`order store refused a command (${response.status})`);
    }
    return (body as { result: unknown }).result;
  }

  return {
    async save(requestId, order) {
      const result = await command(["SET", orderKey(requestId), JSON.stringify(order), "PX", ORDER_RECORD_TTL_MS, "NX"]);
      if (result !== "OK") throw new OrderStoreError("order was not saved");
    },
    async get(requestId) {
      const result = await command(["GET", orderKey(requestId)]);
      if (result === null) return null;
      if (typeof result !== "string") throw new OrderStoreError("stored order has an unexpected shape");
      return parseIssuedOrder(result);
    },
    async claim(requestId) {
      const result = await command(["SET", claimKey(requestId), "1", "PX", CLAIM_TTL_MS, "NX"]);
      if (result === "OK") return true;
      if (result === null) return false;
      throw new OrderStoreError("order store gave an unexpected answer");
    },
  };
}

/** The configured store, or null. Callers must refuse to issue or submit orders when it is null. */
export function getOrderStore(): OrderStore | null {
  const config = getOrderStoreConfig();
  return config ? createRedisOrderStore(config) : null;
}
