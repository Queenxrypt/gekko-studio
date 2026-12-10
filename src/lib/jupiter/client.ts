import "server-only";

import { getJupiterApiKey } from "@/lib/env/server";
import { JupiterParseError, parseExecuteResponse, parseJupiterOrder, readJupiterError, type ExecuteOutcome, type JupiterOrder } from "@/lib/trade/jupiter";

/**
 * Server-only Jupiter Swap API V2 client (https://api.jup.ag/swap/v2).
 * JUPITER_API_KEY, when set, is sent as `x-api-key` and never leaves the
 * server. Without a key Jupiter allows 0.5 requests per second, so /order
 * calls are spaced on this server and a 429 is reported, not retried.
 */

export const JUPITER_BASE_URL = "https://api.jup.ag/swap/v2";

export type JupiterErrorKind = "rejected" | "rate-limited" | "timeout" | "network" | "server" | "malformed";

export class JupiterError extends Error {
  readonly kind: JupiterErrorKind;
  /** Jupiter's own message for a rejected request (e.g. an unsupported pair). */
  readonly providerMessage: string | null;
  constructor(kind: JupiterErrorKind, message: string, providerMessage: string | null = null) {
    super(message);
    this.name = "JupiterError";
    this.kind = kind;
    this.providerMessage = providerMessage;
  }
}

export interface OrderRequest {
  inputMint: string;
  outputMint: string;
  /** Raw base units of the input token. */
  amount: string;
  /** Wallet that will sign. Omit for a quote (no transaction is returned). */
  taker?: string;
}

export interface JupiterClient {
  order(request: OrderRequest): Promise<JupiterOrder>;
  /** Never throws for an outcome Jupiter reported; throws JupiterError only when the outcome is unknown. */
  execute(signedTransaction: string, requestId: string): Promise<ExecuteOutcome>;
}

const ORDER_TIMEOUT_MS = 15_000;
/** /execute waits for the transaction to land; allow longer before calling the outcome unknown. */
const EXECUTE_TIMEOUT_MS = 70_000;
const MAX_QUEUE_WAIT_MS = 6_000;

export function createJupiterClient(
  options: { fetchImpl?: typeof fetch; getApiKey?: () => string | null; now?: () => number; sleep?: (ms: number) => Promise<void> } = {},
): JupiterClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const getApiKey = options.getApiKey ?? (() => getJupiterApiKey());
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let nextSlot = 0;

  async function waitForSlot(keyed: boolean) {
    const spacing = keyed ? 1_000 : 2_100;
    const start = Math.max(now(), nextSlot);
    if (start - now() > MAX_QUEUE_WAIT_MS) throw new JupiterError("rate-limited", "Jupiter request queue is full");
    nextSlot = start + spacing;
    const wait = start - now();
    if (wait > 0) await sleep(wait);
  }

  function headers(key: string | null, json = false): Record<string, string> {
    const h: Record<string, string> = { accept: "application/json" };
    if (json) h["content-type"] = "application/json";
    if (key) h["x-api-key"] = key;
    return h;
  }

  return {
    async order(request) {
      const key = getApiKey();
      await waitForSlot(key !== null);
      const url = new URL(`${JUPITER_BASE_URL}/order`);
      url.searchParams.set("inputMint", request.inputMint);
      url.searchParams.set("outputMint", request.outputMint);
      url.searchParams.set("amount", request.amount);
      if (request.taker) url.searchParams.set("taker", request.taker);
      let response: Response;
      try {
        response = await fetchImpl(url, { headers: headers(key), signal: AbortSignal.timeout(ORDER_TIMEOUT_MS), cache: "no-store" });
      } catch (error) {
        const name = error instanceof Error ? error.name : "";
        if (name === "TimeoutError" || name === "AbortError") throw new JupiterError("timeout", "Jupiter /order timed out");
        throw new JupiterError("network", "Jupiter /order could not be reached");
      }
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      if (response.status === 429) throw new JupiterError("rate-limited", "Jupiter /order rate limited");
      if (response.status >= 500) throw new JupiterError("server", `Jupiter /order responded ${response.status}`);
      if (!response.ok) {
        throw new JupiterError("rejected", `Jupiter /order responded ${response.status}`, readJupiterError(body));
      }
      try {
        return parseJupiterOrder(body);
      } catch (error) {
        if (error instanceof JupiterParseError) {
          // A 200 that is an error object (e.g. no route) rather than an order.
          const message = readJupiterError(body);
          if (message) throw new JupiterError("rejected", "Jupiter /order returned no order", message);
          throw new JupiterError("malformed", `Jupiter /order: ${error.message}`);
        }
        throw error;
      }
    },

    async execute(signedTransaction, requestId) {
      const key = getApiKey();
      let response: Response;
      try {
        response = await fetchImpl(`${JUPITER_BASE_URL}/execute`, {
          method: "POST",
          headers: headers(key, true),
          body: JSON.stringify({ signedTransaction, requestId }),
          signal: AbortSignal.timeout(EXECUTE_TIMEOUT_MS),
          cache: "no-store",
        });
      } catch (error) {
        const name = error instanceof Error ? error.name : "";
        // The transaction may still land: the outcome is unknown, not failed.
        if (name === "TimeoutError" || name === "AbortError") throw new JupiterError("timeout", "Jupiter /execute timed out");
        throw new JupiterError("network", "Jupiter /execute connection failed");
      }
      if (response.status === 429) throw new JupiterError("rate-limited", "Jupiter /execute rate limited");
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new JupiterError("malformed", `Jupiter /execute responded ${response.status} without JSON`);
      }
      try {
        return parseExecuteResponse(body);
      } catch (error) {
        if (error instanceof JupiterParseError) throw new JupiterError("malformed", `Jupiter /execute: ${error.message}`);
        throw error;
      }
    },
  };
}

let defaultClient: JupiterClient | null = null;

export function getJupiterClient(): JupiterClient {
  defaultClient ??= createJupiterClient();
  return defaultClient;
}

export function describeJupiterError(error: JupiterError): string {
  switch (error.kind) {
    case "rejected":
      return error.providerMessage
        ? `Jupiter could not quote this swap: ${error.providerMessage}`
        : "Jupiter could not quote this swap (no route for this pair or amount).";
    case "rate-limited":
      return "Jupiter’s rate limit was reached. The quote will refresh shortly.";
    case "timeout":
      return "Jupiter took too long to respond.";
    case "network":
      return "Jupiter could not be reached.";
    case "server":
      return "Jupiter is having problems right now.";
    case "malformed":
      return "Jupiter returned data in an unexpected format, so it was not used.";
  }
}
